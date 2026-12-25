import { clamp } from "../src/clampy.ts"
import { MODES, codeFor, encodeState, presets, readState } from "./state.js"
import { mountPreview } from "./preview.js"

const compatibilitySource = [
  "A preview gives readers enough context to decide whether to keep reading ",
  "without making them scroll past the whole article. This example keeps the ",
  "first three lines and shows a button only when Clampy cuts the text. The ",
  "full paragraph is still available, and the button can bring it back ",
  "without another search. The same button then returns to the preview so ",
  "you can get back to the rest of the page without scrolling past the ",
  "entire passage again.",
].join("")

const elements = {
  preset: document.querySelector("#preset-select"),
  source: document.querySelector("#source-input"),
  html: document.querySelector("#html-input"),
  clamp: document.querySelector("#clamp-input"),
  height: document.querySelector("#height-input"),
  width: document.querySelector("#width-input"),
  widthOutput: document.querySelector("#width-output"),
  rulerWidth: document.querySelector("#ruler-width"),
  truncationChar: document.querySelector("#truncation-char-input"),
  truncationHTML: document.querySelector("#truncation-html-input"),
  split: document.querySelector("#split-input"),
  search: document.querySelector("#search-input"),
  boundary: document.querySelector("#boundary-input"),
  locale: document.querySelector("#locale-input"),
  summary: document.querySelector("#summary"),
  native: document.querySelector("#native"),
  toggle: document.querySelector("#preview-toggle"),
  clampBadge: document.querySelector("#clamp-badge"),
  stageStatus: document.querySelector("#stage-status"),
  inspectorState: document.querySelector("#inspector-state"),
  reportClamped: document.querySelector("#report-clamped"),
  reportElapsed: document.querySelector("#report-elapsed"),
  reportOriginalSize: document.querySelector("#report-original-size"),
  reportOutputSize: document.querySelector("#report-output-size"),
  reportOriginal: document.querySelector("#report-original"),
  reportOutput: document.querySelector("#report-output"),
  error: document.querySelector("#error-report"),
  sourceCount: document.querySelector("#source-count"),
  observeStrip: document.querySelector("#observe-strip"),
  observerRefresh: document.querySelector("#observer-refresh"),
  live: document.querySelector("#live-region"),
  reset: document.querySelector("#reset-button"),
  share: document.querySelector("#share-button"),
  copyCode: document.querySelector("#copy-code-button"),
  modeButtons: [...document.querySelectorAll("[data-mode]")],
}

let state = readState(window.location.hash)
let previewController = null
let lastResult = null

function setText(element, value) {
  if (element) element.textContent = value
}

function formatSize(value) {
  return `${String(value ?? "").length} chars`
}

function splitCharacters(value) {
  return value
    .split("|")
    .map((part) => (part === "␠" ? " " : part))
    .filter((part) => part.length > 0)
}

function displaySplitCharacters(value) {
  return (value || []).map((part) => (part === " " ? "␠" : part)).join(" | ")
}

function parseHeight(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 180
}

function parseWidth(value) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 180 ? Math.min(Math.round(number), 720) : 420
}

function syncControls() {
  setText(document.querySelector("#generated-code"), codeFor(state))
  elements.source.value = state.source
  elements.html.checked = Boolean(state.html)
  elements.clamp.value = state.clamp
  elements.height.value = String(state.height)
  elements.width.value = String(parseWidth(state.width))
  elements.widthOutput.textContent = `${parseWidth(state.width)} px`
  elements.rulerWidth.textContent = `${parseWidth(state.width)} px`
  elements.truncationChar.value = state.truncationChar
  elements.truncationHTML.value = state.truncationHTML
  elements.split.value = displaySplitCharacters(state.splitOnChars)
  elements.search.value = state.search
  elements.boundary.value = state.boundary
  elements.locale.value = state.locale
  elements.sourceCount.textContent = formatSize(state.source)

  elements.modeButtons.forEach((button) => {
    const active = button.dataset.mode === state.mode
    button.classList.toggle("is-active", active)
    button.setAttribute("aria-pressed", String(active))
  })

  setText(document.querySelector("#mode-help"), MODES[state.mode]?.help)
  elements.observeStrip.hidden = state.mode !== "observe"
}

function applyWidth() {
  const width = `${parseWidth(state.width)}px`
  elements.summary.style.width = width
  elements.native.style.width = width
}

function setExpanded(expanded) {
  elements.toggle.hidden = !lastResult?.didClamp
  elements.toggle.setAttribute("aria-expanded", String(Boolean(expanded)))
  setText(elements.toggle, expanded ? "View excerpt" : "View full")
}

function renderReport(result) {
  lastResult = result
  const output = result?.clamped
  const original = result?.original ?? state.source
  const didClamp = Boolean(result?.didClamp)
  const expanded = Boolean(result?.expanded)
  const error = result?.error || ""

  const elapsed = result?.elapsedMs == null
    ? "—"
    : `${Number(result.elapsedMs).toFixed(2)} ms`
  const outputSize = output === undefined ? "—" : formatSize(output)
  const outputReport = output === undefined
    ? "No truncated HTML returned."
    : output || "(empty output)"
  const inspectorState = error
    ? "Engine error"
    : didClamp
      ? "Content truncated"
      : "Content fits"
  const stageStatus = error
    ? "Could not render"
    : state.mode === "observe"
      ? expanded
        ? "Observer paused"
        : "Observer live"
      : "Rendered just now"
  const observerStatus = expanded
    ? "Refresh to resume observation."
    : "Resize the preview to reflow the excerpt."

  setText(elements.reportClamped, result?.error ? "error" : String(didClamp))
  setText(elements.reportElapsed, elapsed)
  setText(elements.reportOriginalSize, formatSize(original))
  setText(elements.reportOutputSize, outputSize)
  setText(elements.reportOriginal, original || "(empty source)")
  setText(elements.reportOutput, outputReport)
  setText(elements.inspectorState, inspectorState)
  setText(elements.clampBadge, error ? "error" : didClamp ? "clamped" : "fits")
  setText(elements.stageStatus, stageStatus)
  setText(document.querySelector("#observer-status"), observerStatus)
  document.querySelector("#observer-disconnect").disabled = false
  elements.error.hidden = !error
  setText(elements.error, error)
  setExpanded(expanded)
  if (error) elements.live.textContent = `Clampy error: ${error}`
}

function mountEngine() {
  previewController?.destroy()
  applyWidth()
  previewController = mountPreview({
    target: elements.summary,
    native: elements.native,
    state,
    onResult: renderReport,
  })
}

function rerender({ announce = false } = {}) {
  syncControls()
  applyWidth()
  if (previewController) previewController.refresh()
  else mountEngine()
  if (announce) elements.live.textContent = "Preview updated"
}

function updateState(changes, options = {}) {
  Object.assign(state, changes)
  rerender(options)
}

function populatePresets() {
  elements.preset.replaceChildren()
  presets.forEach((preset, index) => {
    const option = document.createElement("option")
    option.value = String(index)
    option.textContent = preset.name
    elements.preset.append(option)
  })
}

function selectPreset() {
  const preset = presets[Number(elements.preset.value)]
  if (!preset) return
  state = { ...preset.state, splitOnChars: [...preset.state.splitOnChars] }
  mountEngine()
  syncControls()
  elements.live.textContent = `Loaded ${preset.name}`
}

async function copyText(value, button, successMessage) {
  try {
    await navigator.clipboard.writeText(value)
    const original = button.textContent
    button.textContent = successMessage
    elements.live.textContent = successMessage
    window.setTimeout(() => {
      button.textContent = original
    }, 1600)
  } catch {
    elements.live.textContent = "Copy unavailable. Select the generated text manually."
  }
}

function wireControls() {
  elements.preset.addEventListener("change", selectPreset)
  elements.reset.addEventListener("click", () => {
    elements.preset.selectedIndex = 0
    state = { ...presets[0].state, splitOnChars: [...presets[0].state.splitOnChars] }
    mountEngine()
    syncControls()
    elements.live.textContent = "Reset to the first preset"
  })
  elements.source.addEventListener("input", () =>
    updateState({ source: elements.source.value })
  )
  elements.html.addEventListener("change", () =>
    updateState({ html: elements.html.checked })
  )
  elements.clamp.addEventListener("change", () =>
    updateState({ clamp: elements.clamp.value.trim() || "auto" })
  )
  elements.height.addEventListener("change", () =>
    updateState({ height: parseHeight(elements.height.value) })
  )
  elements.width.addEventListener("input", () =>
    updateState({ width: parseWidth(elements.width.value) })
  )
  elements.truncationChar.addEventListener("input", () =>
    updateState({ truncationChar: elements.truncationChar.value || "…" })
  )
  elements.truncationHTML.addEventListener("change", () =>
    updateState({ truncationHTML: elements.truncationHTML.value })
  )
  elements.split.addEventListener("change", () =>
    updateState({ splitOnChars: splitCharacters(elements.split.value) })
  )
  elements.search.addEventListener("change", () =>
    updateState({ search: elements.search.value })
  )
  elements.boundary.addEventListener("change", () =>
    updateState({ boundary: elements.boundary.value })
  )
  elements.locale.addEventListener("change", () =>
    updateState({ locale: elements.locale.value.trim() })
  )
  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => updateState({ mode: button.dataset.mode }))
  })
  document.querySelector("#observer-disconnect").addEventListener("click", (event) => {
    previewController?.destroy()
    previewController = null
    event.currentTarget.disabled = true
    elements.toggle.hidden = true
    setText(elements.stageStatus, "Observer disconnected")
    setText(elements.inspectorState, "Last report")
    setText(elements.clampBadge, "restored")
    const status = document.querySelector("#observer-status")
    setText(status, "Refresh or change a setting to reconnect.")
  })
  elements.observerRefresh.addEventListener("click", () => {
    if (previewController) previewController.refresh()
    else mountEngine()
    elements.live.textContent = "Observer refreshed"
  })
  elements.share.addEventListener("click", () => {
    const url = `${window.location.href.split("#")[0]}${encodeState(state)}`
    copyText(url, elements.share, "Link copied")
  })
  elements.copyCode.addEventListener("click", () => {
    copyText(codeFor(state), elements.copyCode, "JS copied")
  })
}

function mountCompatibilityFixture() {
  const excerpt = document.querySelector("#expandable-excerpt")
  const toggle = document.querySelector("#excerpt-toggle")
  if (!excerpt || !toggle) return

  const response = clamp(excerpt, {
    clamp: "3",
    splitOnChars: [" "],
    search: "binary",
    reportDidClamp: true,
  })
  const original = response.original || compatibilitySource
  const clamped = response.clamped || original
  excerpt.textContent = clamped
  toggle.hidden = !response.didClamp
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "false"
    excerpt.textContent = expanded ? original : clamped
    toggle.setAttribute("aria-expanded", String(expanded))
    toggle.textContent = expanded ? "Read less" : "Read more"
  })
}

function layoutReady() {
  const loaded =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener("load", resolve, { once: true }))
  const fonts = document.fonts?.ready ?? Promise.resolve()
  return Promise.all([loaded, fonts])
}

populatePresets()
wireControls()
syncControls()
layoutReady().then(() => {
  mountEngine()
  mountCompatibilityFixture()
})
