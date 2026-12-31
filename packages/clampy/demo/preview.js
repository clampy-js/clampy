import { clamp, measureClamp, observeClamp } from "../src/clampy.ts"
import { isMode, sanitizeHTML } from "./state.js"

const TARGET_STYLE_PROPERTIES = [
  "height",
  "maxHeight",
  "overflow",
  "textOverflow",
]

const NATIVE_STYLE_PROPERTIES = [
  ...TARGET_STYLE_PROPERTIES,
  "display",
  "webkitBoxOrient",
  "webkitLineClamp",
]

function now() {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now()
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function asString(value, fallback = "") {
  return value === undefined || value === null ? fallback : String(value)
}

function asFiniteNumber(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function normalizeState(state = {}) {
  const mode = isMode(state.mode) ? state.mode : "clamp"
  const boundaries = ["grapheme", "word", "sentence"]
  const boundary = boundaries.includes(state.boundary) ? state.boundary : "legacy"

  return {
    source: asString(state.source),
    html: state.html === true,
    mode,
    clamp: asString(state.clamp, "auto") || "auto",
    height: Math.max(0, asFiniteNumber(state.height, 160)),
    width: asFiniteNumber(state.width, 320),
    truncationChar: asString(state.truncationChar, "…") || "…",
    truncationHTML: asString(state.truncationHTML),
    splitOnChars: Array.isArray(state.splitOnChars)
      ? state.splitOnChars.map((value) => String(value))
      : [".", "-", "–", "—", " "],
    search: state.search === "binary" ? "binary" : "linear",
    boundary,
    locale: asString(state.locale),
  }
}

function sanitize(value) {
  return sanitizeHTML(asString(value))
}

function sourceMarkup(state) {
  return state.html ? sanitize(state.source) : null
}

function setSource(element, state) {
  if (state.html) {
    element.innerHTML = sourceMarkup(state)
  } else {
    element.textContent = state.source
  }
  return element.innerHTML
}

function safeInlineSuffix(state) {
  return state.truncationHTML ? sanitize(state.truncationHTML) : undefined
}

function optionsFor(state) {
  const options = {
    clamp: state.clamp,
    truncationChar: state.truncationChar,
    truncationHTML: safeInlineSuffix(state),
    splitOnChars: state.splitOnChars,
    search: state.search,
    reportDidClamp: true,
  }

  if (state.boundary !== "legacy") options.boundary = state.boundary
  if (state.locale) options.locale = state.locale
  return options
}

function isAutoClamp(state) {
  return state.clamp.trim().toLowerCase() === "auto"
}

function isCSSHeightClamp(state) {
  const pattern = /^(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|ch|ex|lh|rlh|vh|vw|vmin|vmax|%)$/i
  return pattern.test(state.clamp.trim())
}

function numericClamp(state) {
  const value = state.clamp.trim()
  if (/^\d+$/.test(value)) return Math.max(0, Number(value))
  return undefined
}

function computedLineHeight(element) {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element)
  if (!style) return 16
  const lineHeight = parseFloat(style.lineHeight)
  if (Number.isFinite(lineHeight)) return lineHeight
  const fontSize = parseFloat(style.fontSize)
  return Number.isFinite(fontSize) ? fontSize * 1.1 : 16
}

function autoLineCount(element, height) {
  const lineHeight = computedLineHeight(element)
  return Math.max(1, Math.floor(height / lineHeight))
}

function styleSnapshot(element, properties) {
  const values = new Map()
  for (const property of properties) {
    values.set(property, element.style[property])
  }
  return values
}

function restoreStyles(element, snapshot) {
  for (const property of snapshot.keys()) {
    element.style[property] = snapshot.get(property) || ""
  }
}

function clearEngineStyles(element, properties = TARGET_STYLE_PROPERTIES) {
  for (const property of properties) {
    element.style[property] = ""
  }
}

function applyFixtureStyles(element, state) {
  clearEngineStyles(element)
  element.style.overflow = "hidden"

  // Clampy's auto mode derives its line count from the element's current
  // height. Give it the fixture height before running the engine, then retain
  // that height so the preview documents the input used for the measurement.
  if (isAutoClamp(state) && state.height > 0) {
    element.style.height = `${state.height}px`
  }
}

function applyPostClampStyles(element, state) {
  if (isCSSHeightClamp(state)) {
    element.style.height = state.clamp.trim()
  }
}

function applyExpandedStyles(element) {
  clearEngineStyles(element)
}

function nativeSupport(state) {
  const unsupported = []
  const lineClamp = numericClamp(state) ?? (isAutoClamp(state) ? "auto" : undefined)

  if (state.mode !== "clamp") unsupported.push(`mode:${state.mode}`)
  if (state.boundary !== "legacy") unsupported.push(`boundary:${state.boundary}`)
  if (state.truncationChar !== "…") unsupported.push("truncationChar")
  if (state.truncationHTML) unsupported.push("truncationHTML")
  if (isCSSHeightClamp(state)) unsupported.push("height-clamp")
  if (lineClamp === undefined && !isCSSHeightClamp(state)) unsupported.push("clamp")

  return {
    lineClamp,
    unsupported,
    supported: unsupported.length === 0,
  }
}

function renderNative(element, state) {
  setSource(element, state)
  clearEngineStyles(element, NATIVE_STYLE_PROPERTIES)

  const support = nativeSupport(state)
  element.dataset.nativeSupported = support.supported ? "true" : "false"
  element.dataset.nativeUnsupported = support.unsupported.join(",")
  element.dataset.nativeMode = state.mode

  if (support.lineClamp === "auto") {
    if (state.height > 0) element.style.height = `${state.height}px`
    element.style.display = "-webkit-box"
    element.style.webkitBoxOrient = "vertical"
    element.style.webkitLineClamp = String(autoLineCount(element, state.height))
    element.style.overflow = "hidden"
  } else if (typeof support.lineClamp === "number") {
    element.style.display = "-webkit-box"
    element.style.webkitBoxOrient = "vertical"
    element.style.webkitLineClamp = String(support.lineClamp)
    element.style.overflow = "hidden"
  } else if (isCSSHeightClamp(state)) {
    // CSS has no portable height-plus-ellipsis primitive. Show the honest
    // visual comparison: clip at the requested height and mark the capability
    // as partial in data-native-supported/data-native-unsupported.
    element.style.maxHeight = state.clamp.trim()
    element.style.overflow = "hidden"
  }

  return support
}

function findToggle(target) {
  const root = target.parentElement
  if (!root) return null

  const explicit = root.querySelector("[data-clampy-toggle], [data-preview-toggle]")
  if (explicit) return explicit
  if (!target.id) return null
  const controlled = Array.from(root.querySelectorAll("button[aria-controls]")).find(
    (button) => button.getAttribute("aria-controls") === target.id,
  )
  return controlled ?? root.querySelector("button")
}

function resultFor(report, elapsedMs, expanded, error = "") {
  return {
    original: report?.original ?? "",
    clamped: report?.clamped,
    didClamp: Boolean(report?.didClamp),
    elapsedMs,
    expanded,
    error,
  }
}

/**
 * Mount Clampy's engine and the CSS line-clamp comparison into two UI-owned
 * elements. Width and typography intentionally stay with the caller.
 */
export function mountPreview({ target, native, state, onResult }) {
  const hasMarkup = (element) => element && typeof element.innerHTML === "string"
  if (!hasMarkup(target) || !hasMarkup(native)) {
    throw new TypeError("mountPreview requires target and native elements")
  }

  let expanded = false
  let destroyed = false
  let controller = null
  let controllerSource = ""
  let lastReport = { original: "", clamped: undefined, didClamp: false }
  let lastResult = resultFor(lastReport, 0, expanded)
  let targetStyles = styleSnapshot(target, TARGET_STYLE_PROPERTIES)
  let nativeStyles = styleSnapshot(native, NATIVE_STYLE_PROPERTIES)
  let toggleElement = findToggle(target)
  let removeToggleListener = null

  const sourceKey = (current) => JSON.stringify(current)

  const syncToggleA11y = (didClamp = lastResult.didClamp) => {
    if (!toggleElement || !toggleElement.isConnected) {
      if (removeToggleListener) removeToggleListener()
      removeToggleListener = null
      toggleElement = findToggle(target)
      if (!toggleElement) return
    }

    toggleElement.setAttribute("aria-expanded", String(expanded))
    if (target.id) toggleElement.setAttribute("aria-controls", target.id)
    if ("hidden" in toggleElement && !expanded) toggleElement.hidden = !didClamp
    if ("hidden" in toggleElement && expanded) toggleElement.hidden = false

    if (removeToggleListener) return
    const onToggle = (event) => {
      if (event.type === "keydown") {
        const keyEvent = event
        if (keyEvent.key !== "Enter" && keyEvent.key !== " ") return
        keyEvent.preventDefault()
      }
      toggle()
    }
    toggleElement.addEventListener("click", onToggle)
    const hasKeyboardToggle = !(toggleElement instanceof HTMLButtonElement)
    if (hasKeyboardToggle) toggleElement.addEventListener("keydown", onToggle)
    removeToggleListener = () => {
      toggleElement?.removeEventListener("click", onToggle)
      if (hasKeyboardToggle) toggleElement?.removeEventListener("keydown", onToggle)
    }
  }

  const publish = (report, started, error = "") => {
    if (destroyed) return lastResult
    if (report) lastReport = report
    const result = resultFor(lastReport, Math.max(0, now() - started), expanded, error)
    lastResult = result
    syncToggleA11y(result.didClamp)
    onResult?.(result)
    return result
  }

  const renderNativeFor = (current) => {
    try {
      renderNative(native, current)
    } catch (error) {
      native.dataset.nativeSupported = "false"
      native.dataset.nativeUnsupported = `error:${errorMessage(error)}`
    }
  }

  const reportError = (started, error) => publish(
    {
      original: target.innerHTML,
      clamped: undefined,
      didClamp: false,
    },
    started,
    errorMessage(error),
  )

  const runClamp = (current, started) => {
    setSource(target, current)
    applyFixtureStyles(target, current)
    const report = clamp(target, optionsFor(current))
    applyPostClampStyles(target, current)
    return publish(report, started)
  }

  const runMeasure = (current, started) => {
    setSource(target, current)
    applyExpandedStyles(target)
    const report = measureClamp(target, optionsFor(current))
    // measureClamp intentionally leaves target.innerHTML untouched. Keeping
    // it as the source is important for the measure-mode demonstration and
    // for callers that rely on the non-mutating API guarantee.
    return publish(report, started)
  }

  const runObserve = (current, started) => {
    const key = sourceKey(current)
    if (controller && controllerSource !== key) {
      controller.disconnect()
      controller = null
    }

    setSource(target, current)
    applyFixtureStyles(target, current)
    const options = optionsFor(current)
    options.onChange = (report) => {
      applyPostClampStyles(target, current)
      publish(report, now())
    }

    if (!controller) {
      controllerSource = key
      const previousResult = lastResult
      controller = observeClamp(target, options)
      // observeClamp invokes onChange synchronously during construction. The
      // fallback keeps the contract true if a compatible implementation does
      // not issue that initial callback.
      if (lastResult === previousResult) publish(controller.refresh(), started)
      return lastResult
    }

    const previousResult = lastResult
    const report = controller.refresh()
    if (lastResult === previousResult) publish(report, started)
    return lastResult
  }

  const runners = {
    clamp: runClamp,
    measure: runMeasure,
    observe: runObserve,
  }

  const refresh = () => {
    if (destroyed) return lastResult
    expanded = false
    const started = now()
    const current = normalizeState(state)
    renderNativeFor(current)

    try {
      if (current.mode !== "observe" && controller) {
        controller.disconnect()
        controller = null
      }
      const run = runners[current.mode] || runners.clamp
      return run(current, started)
    } catch (error) {
      return reportError(started, error)
    }
  }

  const restore = () => {
    if (destroyed) return lastResult
    expanded = true
    const started = now()
    const current = normalizeState(state)
    try {
      if (controller && controllerSource === sourceKey(current)) {
        controller.restore()
      } else {
        controller?.disconnect()
        controller = null
        setSource(target, current)
      }
      applyExpandedStyles(target)
      return publish(lastReport, started)
    } catch (error) {
      return reportError(started, error)
    }
  }

  function toggle() {
    return expanded ? refresh() : restore()
  }

  const destroy = () => {
    if (destroyed) return
    destroyed = true
    controller?.disconnect()
    controller = null
    removeToggleListener?.()
    removeToggleListener = null
    const current = normalizeState(state)
    try {
      setSource(target, current)
      setSource(native, current)
    } finally {
      restoreStyles(target, targetStyles)
      restoreStyles(native, nativeStyles)
    }
  }

  // Re-read the toggle after the UI has had a chance to add it between calls.
  renderNativeFor(normalizeState(state))
  const initial = refresh()

  // Keep the initial call synchronous while exposing only the lifecycle
  // methods promised by the playground contract.
  void initial
  return { refresh, restore, destroy, toggle }
}

