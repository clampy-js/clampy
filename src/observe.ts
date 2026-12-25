import { clamp } from "./clampy"
import type { IClampOptions, IClampReport } from "./clampy"

export interface IObserveClampOptions extends IClampOptions {
  /** Called after the initial clamp and each subsequent refresh. */
  onChange?: (report: IClampReport) => void
}

export interface IObserveClamp {
  /** Restore the source, resume observation, and clamp again. */
  refresh(): IClampReport
  /** Restore the source and pause automatic refreshes until refresh is called. */
  restore(): void
  /** Stop observing and restore the source. */
  disconnect(): void
}

interface ILayoutSnapshot {
  width: number
  height: number
  font: string
}

const FONT_METRIC_PROPERTIES = new Set([
  "letter-spacing",
  "line-height",
  "text-indent",
  "text-rendering",
  "text-transform",
  "white-space",
  "word-spacing",
])

function fontSignature(style: CSSStyleDeclaration): string {
  const values: string[] = []
  for (let index = 0; index < style.length; index++) {
    const property = style.item(index)
    if (!property.startsWith("font") && !FONT_METRIC_PROPERTIES.has(property)) {
      continue
    }
    values.push(`${property}:${style.getPropertyValue(property)}`)
  }
  return values.join(";")
}

function sameSnapshot(current: ILayoutSnapshot, next: ILayoutSnapshot): boolean {
  return (
    current.width === next.width &&
    current.height === next.height &&
    current.font === next.font
  )
}

/**
 * Keep an element clamped as its size or computed typography changes.
 *
 * The element's initial innerHTML is the source of truth. Every refresh starts
 * from that source, so a second clamp never tries to truncate already-clamped
 * markup.
 */
export function observeClamp(
  element: HTMLElement,
  options: IObserveClampOptions = {}
): IObserveClamp {
  const source = element.innerHTML
  const onChange = options.onChange
  let disconnected = false
  let paused = false
  let lastSnapshot: ILayoutSnapshot
  let lastReport: IClampReport
  let nextRefreshId = 0
  let pendingRefreshId: number | undefined

  const takeSnapshot = (): ILayoutSnapshot => {
    const rect = element.getBoundingClientRect()
    const style = window.getComputedStyle(element)
    const horizontalBox = [
      "padding-left",
      "padding-right",
      "border-left-width",
      "border-right-width",
    ].reduce(
      (total, property) => total + (parseFloat(style.getPropertyValue(property)) || 0),
      0
    )
    return {
      width: Math.max(rect.width - horizontalBox, 0),
      height: rect.height,
      font: fontSignature(style),
    }
  }

  const render = (): IClampReport => {
    element.innerHTML = source
    const report = clamp(element, {
      ...options,
      reportDidClamp: true,
    }) as IClampReport
    lastReport = report
    lastSnapshot = takeSnapshot()
    onChange?.(report)
    return report
  }

  const refresh = (): IClampReport => {
    if (disconnected) {
      return lastReport
    }

    pendingRefreshId = undefined
    paused = false
    return render()
  }

  const scheduleRefresh = () => {
    if (pendingRefreshId !== undefined) {
      return
    }

    const refreshId = ++nextRefreshId
    pendingRefreshId = refreshId
    const run = () => {
      if (pendingRefreshId !== refreshId) {
        return
      }

      pendingRefreshId = undefined
      if (!disconnected && !paused) {
        refresh()
      }
    }

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(run)
    } else {
      setTimeout(run, 0)
    }
  }

  const restore = (): void => {
    if (disconnected) {
      return
    }

    pendingRefreshId = undefined
    paused = true
    element.innerHTML = source
    lastSnapshot = takeSnapshot()
  }

  const checkForLayoutChange = () => {
    if (disconnected || paused) {
      return
    }
    if (!sameSnapshot(lastSnapshot, takeSnapshot())) {
      scheduleRefresh()
    }
  }

  const resizeObserver = typeof ResizeObserver === "undefined"
    ? undefined
    : new ResizeObserver(checkForLayoutChange)

  const mutationObserver = typeof MutationObserver === "undefined"
    ? undefined
    : new MutationObserver(checkForLayoutChange)

  const fontSet = typeof document === "undefined" ? undefined : document.fonts
  const onFontsLoaded = () => {
    if (!disconnected && !paused) {
      refresh()
    }
  }

  const initialReport = render()
  lastReport = initialReport

  if (resizeObserver) {
    resizeObserver.observe(element)
  }
  if (mutationObserver) {
    let ancestor: Element | null = element
    while (ancestor) {
      mutationObserver.observe(ancestor, {
        attributes: true,
        attributeFilter: ["class", "dir", "hidden", "lang", "style"],
      })
      ancestor = ancestor.parentElement
    }
    const head = element.ownerDocument.head
    if (head) {
      mutationObserver.observe(head, {
        attributes: true,
        attributeFilter: ["disabled", "href", "media", "rel", "type"],
        childList: true,
        subtree: true,
      })
    }
  }

  // FontFaceSet is not present in every browser supported by v2. The feature
  // check keeps observeClamp usable in those browsers and in lightweight DOM
  // test environments.
  fontSet?.addEventListener?.("loadingdone", onFontsLoaded)
  fontSet?.addEventListener?.("loadingerror", onFontsLoaded)

  return {
    refresh,
    restore,
    disconnect: () => {
      if (disconnected) {
        return
      }

      disconnected = true
      paused = true
      pendingRefreshId = undefined
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      fontSet?.removeEventListener?.("loadingdone", onFontsLoaded)
      fontSet?.removeEventListener?.("loadingerror", onFontsLoaded)
      element.innerHTML = source
    },
  }
}
