const MAX_SOURCE_LENGTH = 32000
const MAX_HASH_LENGTH = 120000
const MAX_TRUNCATION_HTML_LENGTH = 1200
const MAX_TRUNCATION_CHAR_LENGTH = 8
const MAX_SPLIT_CHARS = 8
const MAX_SPLIT_CHAR_LENGTH = 8
const MAX_LOCALE_LENGTH = 35

const INLINE_TAGS = new Set([
  "b",
  "code",
  "del",
  "em",
  "i",
  "ins",
  "kbd",
  "mark",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "u",
])
const DROP_CONTENT_TAGS = new Set([
  "audio",
  "canvas",
  "embed",
  "iframe",
  "math",
  "object",
  "script",
  "style",
  "svg",
  "template",
  "video",
])

export const MODES = Object.freeze({
  clamp: Object.freeze({
    help: "Mutates the preview to the chosen boundary.",
    importName: "clamp",
    call: (options) =>
      `const report = clamp(element, {\n${options},\n` +
      "    reportDidClamp: true\n  })",
    suffix: "",
  }),
  observe: Object.freeze({
    help: "Keeps the source live as the preview width changes.",
    importName: "observeClamp",
    call: (options) =>
      `const controller = observeClamp(element, {\n${options},\n` +
      "    onChange(report) {\n      console.log(report)\n    },\n  })",
    suffix:
      "\n\n// controller.refresh(), controller.restore(), and " +
      "controller.disconnect() are available.",
  }),
  measure: Object.freeze({
    help: "Reports a clamp without mutating the source content.",
    importName: "measureClamp",
    call: (options) => `const report = measureClamp(element, {\n${options}\n  })`,
    suffix: "",
  }),
})

export const MODE_NAMES = Object.freeze(Object.keys(MODES))

export function isMode(value) {
  return typeof value === "string" && MODE_NAMES.includes(value)
}

const ENGLISH_SOURCE = [
  "A useful preview gives readers enough context to decide whether to keep ",
  "reading without making them scroll past the whole article. ",
  "It preserves the shape of the original message, keeps the important ",
  "opening sentences visible, and adds a compact suffix when the remaining ",
  "content does not fit. ",
  "Try changing the width, clamp, search strategy, or Unicode boundary to ",
  "see how the same source responds. ",
  "The full paragraph remains available so an expanded view can return to ",
  "the exact source without running another search. ",
  "This deliberately long plain-text example also makes responsive changes ",
  "easy to compare in the two-column playground.",
].join("")

const PRESET_DEFINITIONS = [
  {
    name: "English prose",
    state: {
      source: ENGLISH_SOURCE,
      html: false,
      mode: "clamp",
      clamp: "3",
      height: 180,
      width: 320,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: [".", "-", "–", "—", " "],
      search: "binary",
      boundary: "legacy",
      locale: "",
    },
  },
  {
    name: "日本語の文章",
    state: {
      source: [
        "寿司を食べます。東京へ行きます。",
        "短い段落の中にも、自然な区切りと絵文字 😊 を入れてあります。",
        "画面の幅を変えて、単語境界と文章境界の違いを試してください。",
      ].join(""),
      html: false,
      mode: "clamp",
      clamp: "3",
      height: 180,
      width: 280,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: ["。", "、", " "],
      search: "binary",
      boundary: "word",
      locale: "ja",
    },
  },
  {
    name: "العربية RTL",
    state: {
      source: [
        "مرحباً بالعالم، هذا نص عربي طويل لاختبار القص داخل مساحة ضيقة. ",
        "تتغير النتيجة عندما يتغير العرض، مع الحفاظ على حدود الكلمات ",
        "واتجاه القراءة من اليمين إلى اليسار.",
      ].join(""),
      html: false,
      mode: "observe",
      clamp: "3",
      height: 180,
      width: 300,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: ["،", ".", " "],
      search: "linear",
      boundary: "word",
      locale: "ar",
    },
  },
  {
    name: "Emoji graphemes",
    state: {
      source: [
        "👩🏽‍💻 builds resilient interfaces; family emoji 👨‍👩‍👧‍👦 and combining ",
        "marks café should stay intact when the preview is shortened. ",
        "Resize the panel to compare grapheme-aware boundaries with the ",
        "legacy splitter.",
      ].join(""),
      html: false,
      mode: "measure",
      clamp: "2",
      height: 150,
      width: 260,
      truncationChar: "…",
      truncationHTML: "",
      splitOnChars: [";", ",", " "],
      search: "binary",
      boundary: "grapheme",
      locale: "en",
    },
  },
  {
    name: "Nested inline markup",
    state: {
      source: [
        "A <strong>carefully <em>nested</em> inline</strong> example keeps ",
        "<mark>formatting</mark> while Clampy shortens the visible text. ",
        "The suffix can contain <code>safe inline code</code> too.",
      ].join(""),
      html: true,
      mode: "clamp",
      clamp: "3",
      height: 180,
      width: 320,
      truncationChar: "…",
      truncationHTML: " <strong>more</strong>",
      splitOnChars: [".", " ", "-"],
      search: "linear",
      boundary: "legacy",
      locale: "",
    },
  },
]

const DEFAULT_STATE = {
  ...PRESET_DEFINITIONS[0].state,
  splitOnChars: [...PRESET_DEFINITIONS[0].state.splitOnChars],
}

function cloneState(state) {
  return { ...state, splitOnChars: [...state.splitOnChars] }
}

function asBoundedString(value, maxLength) {
  if (typeof value !== "string" || value.length > maxLength) return null
  return value
}

function sanitizePlainText(value) {
  const string = asBoundedString(value, MAX_SOURCE_LENGTH)
  if (string === null) return ""
  // Remove controls that can make a copied example misleading while keeping
  // all normal Unicode, including zero-width joiners and combining marks.
  return string.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
}

function appendText(output, text) {
  // A raw less-than sign could become markup when the return value is assigned
  // to innerHTML. Ampersands are intentionally retained so existing entities
  // keep their normal HTML meaning without introducing an executable feature.
  return output + text.replace(/</g, "&lt;")
}

/**
 * Keep only attribute-free inline formatting. Unknown tags are removed but
 * their text is retained; content-bearing executable/resource tags are
 * removed through their matching closing tag as well.
 */
export function sanitizeHTML(value) {
  const input = asBoundedString(value, MAX_SOURCE_LENGTH)
  if (input === null || input === "") return ""

  const tagPattern = /<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>/g
  const openTags = []
  const droppedTags = []
  let output = ""
  let cursor = 0

  const consumeTag = (rawTag) => {
    const match = rawTag.match(/^<\s*(\/)?\s*([A-Za-z][A-Za-z0-9:-]*)\b/i)
    if (!match) return

    const closing = Boolean(match[1])
    const name = match[2].toLowerCase()
    const selfClosing = /\/\s*>$/.test(rawTag)

    if (droppedTags.length > 0) {
      if (closing && droppedTags[droppedTags.length - 1] === name) droppedTags.pop()
      else if (!closing && DROP_CONTENT_TAGS.has(name) && !selfClosing) droppedTags.push(name)
      return
    }

    if (DROP_CONTENT_TAGS.has(name)) {
      if (!closing && !selfClosing) droppedTags.push(name)
      return
    }

    if (name === "br") {
      if (!closing) output += "<br>"
      return
    }

    if (!INLINE_TAGS.has(name)) return

    if (closing) {
      const index = openTags.lastIndexOf(name)
      if (index < 0) return
      for (let position = openTags.length - 1; position >= index; position--) {
        output += `</${openTags[position]}>`
      }
      openTags.length = index
      return
    }

    output += `<${name}>`
    if (!selfClosing) openTags.push(name)
  }

  for (const match of input.matchAll(tagPattern)) {
    const index = match.index ?? 0
    if (droppedTags.length === 0) output = appendText(output, input.slice(cursor, index))
    consumeTag(match[0])
    cursor = index + match[0].length
  }

  if (droppedTags.length === 0) output = appendText(output, input.slice(cursor))
  for (let position = openTags.length - 1; position >= 0; position--) {
    output += `</${openTags[position]}>`
  }
  return output
}

function sanitizeTruncationChar(value) {
  const string = asBoundedString(value, MAX_TRUNCATION_CHAR_LENGTH)
  if (string === null) return null
  const clean = Array.from(string)
    .filter((character) => !/[\u0000-\u001F\u007F<>]/.test(character))
    .slice(0, MAX_TRUNCATION_CHAR_LENGTH)
    .join("")
  return clean || "…"
}

function validClamp(value) {
  if (typeof value !== "string") return null
  const clamp = value.trim().toLowerCase()
  if (clamp === "auto") return clamp

  if (/^\d+$/.test(clamp)) {
    const lines = Number(clamp)
    return lines >= 1 && lines <= 100 ? clamp : null
  }

  const css = clamp.match(/^(\d+(?:\.\d+)?)(px|em)$/)
  if (!css) return null
  const amount = Number(css[1])
  const max = css[2] === "px" ? 2000 : 100
  return amount >= 1 && amount <= max ? clamp : null
}

function validDimension(value, minimum, maximum) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  const rounded = Math.round(value)
  return rounded >= minimum && rounded <= maximum ? rounded : null
}

function validLocale(value) {
  if (typeof value !== "string" || value.length > MAX_LOCALE_LENGTH) return null
  const locale = value.trim()
  if (locale === "") return ""
  return /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(locale) ? locale : null
}

function validSplitOnChars(value) {
  if (!Array.isArray(value) || value.length > MAX_SPLIT_CHARS) return null
  const result = []
  for (const item of value) {
    if (
      typeof item !== "string" ||
      item.length === 0 ||
      item.length > MAX_SPLIT_CHAR_LENGTH
    ) {
      return null
    }
    result.push(item)
  }
  return result.length > 0 ? result : null
}

function hasOwnStateFields(value) {
  return [
    "source",
    "html",
    "mode",
    "clamp",
    "height",
    "width",
    "truncationChar",
    "truncationHTML",
    "splitOnChars",
    "search",
    "boundary",
    "locale",
  ].every((key) => Object.prototype.hasOwnProperty.call(value, key))
}

function normalizeState(value, strict) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  if (strict && !hasOwnStateFields(value)) return null

  const fallback = DEFAULT_STATE
  const sourceValue = typeof value.source === "string" && value.source.length <= MAX_SOURCE_LENGTH
    ? value.source
    : strict
      ? null
      : fallback.source
  const html = typeof value.html === "boolean" ? value.html : strict ? null : fallback.html
  const mode = isMode(value.mode) ? value.mode : strict ? null : fallback.mode
  const clamp = validClamp(value.clamp) ?? (strict ? null : fallback.clamp)
  const height = validDimension(value.height, 40, 2000) ?? (strict ? null : fallback.height)
  const width = validDimension(value.width, 80, 1600) ?? (strict ? null : fallback.width)
  const truncationChar =
    sanitizeTruncationChar(value.truncationChar) ??
    (strict ? null : fallback.truncationChar)
  const truncationHTMLValue = asBoundedString(value.truncationHTML, MAX_TRUNCATION_HTML_LENGTH)
  const truncationHTML = truncationHTMLValue === null
    ? strict
      ? null
      : fallback.truncationHTML
    : sanitizeHTML(truncationHTMLValue)
  const splitOnChars =
    validSplitOnChars(value.splitOnChars) ??
    (strict ? null : [...fallback.splitOnChars])
  const search = value.search === "linear" || value.search === "binary"
    ? value.search
    : strict
      ? null
      : fallback.search
  const boundaries = ["legacy", "grapheme", "word", "sentence"]
  const boundary = boundaries.includes(value.boundary)
    ? value.boundary
    : strict
      ? null
      : fallback.boundary
  const locale = validLocale(value.locale) ?? (strict ? null : fallback.locale)

  const normalizedFields = [
    sourceValue,
    html,
    mode,
    clamp,
    height,
    width,
    truncationChar,
    truncationHTML,
    splitOnChars,
    search,
    boundary,
    locale,
  ]
  if (normalizedFields.some((item) => item === null)) {
    return null
  }

  return {
    source: html ? sanitizeHTML(sourceValue) : sanitizePlainText(sourceValue),
    html,
    mode,
    clamp,
    height,
    width,
    truncationChar,
    truncationHTML,
    splitOnChars,
    search,
    boundary,
    locale,
  }
}

export const presets = Object.freeze(
  PRESET_DEFINITIONS.map(({ name, state }) => Object.freeze({
    name,
    state: Object.freeze(normalizeState(state, true)),
  })),
)

function fragmentFromInput(hash) {
  if (typeof hash !== "string") return ""
  const value = hash.trim()
  if (value.length === 0 || value.length > MAX_HASH_LENGTH) return ""
  const marker = value.indexOf("#")
  return marker >= 0 ? value.slice(marker + 1) : value
}

function decodeStatePayload(hash) {
  const fragment = fragmentFromInput(hash)
  if (fragment.length === 0 || fragment.length > MAX_HASH_LENGTH) return null
  let payload
  try {
    payload = decodeURIComponent(fragment)
  } catch {
    return null
  }
  if (payload.length > MAX_SOURCE_LENGTH + 5000) return null
  try {
    return JSON.parse(payload)
  } catch {
    return null
  }
}

export function readState(hash) {
  const parsed = decodeStatePayload(hash)
  return cloneState(normalizeState(parsed, true) ?? DEFAULT_STATE)
}

function jsLiteral(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003C")
    .replace(/>/g, "\\u003E")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}

function optionLines(state) {
  const lines = [
    `  clamp: ${jsLiteral(state.clamp)}`,
    `  truncationChar: ${jsLiteral(sanitizeTruncationChar(state.truncationChar) || "…")}`,
    `  truncationHTML: ${jsLiteral(sanitizeHTML(state.truncationHTML))}`,
    `  splitOnChars: ${jsLiteral(state.splitOnChars)}`,
    `  search: ${jsLiteral(state.search)}`,
  ]
  if (state.boundary !== "legacy") lines.push(`  boundary: ${jsLiteral(state.boundary)}`)
  if (state.locale) lines.push(`  locale: ${jsLiteral(state.locale)}`)
  return lines
}

export function codeFor(state) {
  const normalized = normalizeState(state, false) || cloneState(DEFAULT_STATE)
  const source = normalized.html
    ? sanitizeHTML(normalized.source)
    : sanitizePlainText(normalized.source)
  const sourceProperty = normalized.html ? "innerHTML" : "textContent"
  const lines = optionLines(normalized)
  const options = `    ${lines.join(",\n    ")}`
  const mode = MODES[normalized.mode] || MODES.clamp

  return [
    `import { ${mode.importName} } from "@clampy-js/clampy"`,
    "",
    'const element = document.querySelector("#summary")',
    "if (!(element instanceof HTMLElement)) {",
    '  throw new Error("Missing #summary element")',
    "}",
    `element.${sourceProperty} = ${jsLiteral(source)}`,
    "",
    mode.call(options),
    mode.suffix,
  ].join("\n").trim() + "\n"
}

export function encodeState(state) {
  const normalized = normalizeState(state, false) || cloneState(DEFAULT_STATE)
  try {
    return `#${encodeURIComponent(JSON.stringify(normalized))}`
  } catch {
    return `#${encodeURIComponent(JSON.stringify(DEFAULT_STATE))}`
  }
}
