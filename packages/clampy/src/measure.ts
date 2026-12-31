import { clamp, ClampOptions, IClampReport } from "./clampy"

const dynamicStyleProperties = new Set([
  "height",
  "min-height",
  "max-height",
  "width",
  "min-width",
  "max-width",
  "block-size",
  "min-block-size",
  "max-block-size",
  "inline-size",
  "min-inline-size",
  "max-inline-size",
  "top",
  "right",
  "bottom",
  "left",
  "inset",
  "inset-block",
  "inset-block-start",
  "inset-block-end",
  "inset-inline",
  "inset-inline-start",
  "inset-inline-end",
])

/**
 * Copies the style that affects layout from an element to its clone.
 *
 * The clone is mounted outside the source's layout tree, so selectors that
 * depend on an ancestor no longer match it. Copying the computed declarations
 * keeps fonts, spacing, display modes, and nested element styles equivalent
 * while leaving height free to change as Clampy truncates the clone.
 */
let measureSequence = 0

function copyLayoutStyle(source: HTMLElement, rule: CSSStyleRule, win: Window) {
  const computed = win.getComputedStyle(source)

  for (let index = 0; index < computed.length; index++) {
    const property = computed.item(index)
    if (dynamicStyleProperties.has(property)) {
      continue
    }

    rule.style.setProperty(property, computed.getPropertyValue(property))
  }

  // A fixed pixel width preserves the source's available line width when the
  // source used a percentage, auto width, flex/grid sizing, or a parent rule.
  rule.style.width = computed.width

  // An explicitly sized element must retain its height. Natural height is
  // intentionally left dynamic so the temporary element can shrink after
  // Clampy rewrites its contents.
  if (source.style.height || source.scrollHeight > source.clientHeight) {
    rule.style.height = computed.height
  }
}

interface LayoutStyleSheet {
  element: HTMLStyleElement
  markerAttribute: string
  originalMarkers: Map<HTMLElement, string | null>
}

function copyLayoutTree(
  source: HTMLElement,
  target: HTMLElement,
  win: Window,
  host: HTMLElement
): LayoutStyleSheet {
  const markerAttribute = "data-clampy-measure"
  const markerPrefix = `m${measureSequence++}`
  const styleElement = host.ownerDocument.createElement("style")
  const originalMarkers = new Map<HTMLElement, string | null>()
  host.appendChild(styleElement)
  const sheet = styleElement.sheet

  if (!sheet) {
    throw new Error("measureClamp could not create a temporary stylesheet")
  }

  const sourceElements = [source, ...Array.from(source.querySelectorAll<HTMLElement>("*"))]
  const targetElements = [target, ...Array.from(target.querySelectorAll<HTMLElement>("*"))]
  const count = Math.min(sourceElements.length, targetElements.length)

  for (let index = 0; index < count; index++) {
    const targetElement = targetElements[index]
    const markerValue = `${markerPrefix}-${index}`
    originalMarkers.set(targetElement, targetElement.getAttribute(markerAttribute))
    targetElement.setAttribute(markerAttribute, markerValue)

    const ruleIndex = sheet.insertRule(`[${markerAttribute}="${markerValue}"] {}`)
    copyLayoutStyle(sourceElements[index], sheet.cssRules[ruleIndex] as CSSStyleRule, win)
  }

  return { element: styleElement, markerAttribute, originalMarkers }
}

function restoreLayoutTree(layout: LayoutStyleSheet, clone: HTMLElement) {
  for (const element of [clone, ...Array.from(clone.querySelectorAll<HTMLElement>("*"))]) {
    if (!element.hasAttribute(layout.markerAttribute)) {
      continue
    }

    const originalMarker = layout.originalMarkers.get(element)
    if (originalMarker === null || originalMarker === undefined) {
      element.removeAttribute(layout.markerAttribute)
    } else {
      element.setAttribute(layout.markerAttribute, originalMarker)
    }
  }

  layout.element.remove()
}

/**
 * Measures the result of {@link clamp} without changing the supplied element.
 *
 * The element is deep-cloned into an offscreen, layout-participating container;
 * Clampy then runs against that clone. The temporary container is removed in a
 * `finally` block, including when clamping throws.
 *
 * @param element The HTMLElement whose content should be measured.
 * @param options The Clamp options.
 * @returns The same report shape returned by `clamp(..., { reportDidClamp: true })`.
 */
export function measureClamp(element: HTMLElement, options?: ClampOptions): IClampReport {
  const doc = element.ownerDocument
  const win = doc.defaultView

  if (!win) {
    throw new Error("measureClamp requires an element associated with a window")
  }

  const host = doc.createElement("div")
  const clone = element.cloneNode(true) as HTMLElement
  const sourceRect = element.getBoundingClientRect()
  const mountPoint = doc.body || doc.documentElement

  if (!mountPoint) {
    throw new Error("measureClamp requires a document with a mount point")
  }

  // A fixed, invisible element participates in layout but cannot shift or
  // paint the page. Its width matches the source border box; the clone gets a
  // computed width below so content-box and margin calculations remain stable.
  host.style.cssText = [
    "position:fixed",
    "left:-100000px",
    "top:0",
    `width:${sourceRect.width}px`,
    `height:${sourceRect.height}px`,
    "overflow:visible",
    "visibility:hidden",
    "opacity:0",
    "pointer-events:none",
  ].join(";")

  let layout: LayoutStyleSheet | undefined
  try {
    mountPoint.appendChild(host)
    layout = copyLayoutTree(element, clone, win, host)
    host.appendChild(clone)
    const response = clamp(
      clone,
      Object.assign({}, options, { reportDidClamp: true })
    ) as IClampReport
    const wasClamped = response.clamped !== undefined
    restoreLayoutTree(layout, clone)
    const clamped = wasClamped ? clone.innerHTML : undefined

    return Object.assign(response, {
      original: element.innerHTML,
      clamped,
      didClamp: clamped !== undefined && clamped !== element.innerHTML,
    }) as IClampReport
  } finally {
    try {
      if (layout && layout.element.parentNode) {
        restoreLayoutTree(layout, clone)
      }
    } finally {
      host.remove()
    }
  }
}
