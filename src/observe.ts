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
  destroy(): void
}

/**
 * Keep an element clamped as its width or loaded fonts change.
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
  let destroyed = false
  let paused = false
  let lastWidth: number | undefined
  let lastReport: IClampReport
  let nextRefreshId = 0
  let pendingRefreshId: number | undefined

  const measureWidth = () => {
    const rect = element.getBoundingClientRect()
    const style = window.getComputedStyle(element)
    const horizontalBox = [
      "padding-left",
      "padding-right",
      "border-left-width",
      "border-right-width",
    ].reduce((total, property) => total + (parseFloat(style.getPropertyValue(property)) || 0), 0)
    return Math.max(rect.width - horizontalBox, 0)
  }

  const render = (): IClampReport => {
    element.innerHTML = source
    const report = clamp(element, {
      ...options,
      reportDidClamp: true,
    }) as IClampReport
    lastReport = report
    lastWidth = measureWidth()
    onChange?.(report)
    return report
  }

  const refresh = (): IClampReport => {
    if (destroyed) {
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
      if (!destroyed && !paused) {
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
    if (destroyed) {
      return
    }

    pendingRefreshId = undefined
    paused = true
    element.innerHTML = source
    lastWidth = measureWidth()
  }

  const onResize = (entries: ResizeObserverEntry[]) => {
    if (destroyed || paused) {
      return
    }

    const width = entries[entries.length - 1]?.contentRect.width
    if (width === undefined || width === lastWidth) {
      return
    }

    lastWidth = width
    scheduleRefresh()
  }

  const resizeObserver = typeof ResizeObserver === "undefined"
    ? undefined
    : new ResizeObserver(onResize)

  const fontSet = typeof document === "undefined" ? undefined : document.fonts
  const onFontsLoaded = () => {
    if (!destroyed && !paused) {
      refresh()
    }
  }

  // FontFaceSet is not present in every browser supported by v2. The feature
  // check keeps observeClamp usable in those browsers and in lightweight DOM
  // test environments.
  fontSet?.addEventListener?.("loadingdone", onFontsLoaded)

  const initialReport = render()
  if (resizeObserver) {
    resizeObserver.observe(element)
  }

  lastReport = initialReport

  return {
    refresh,
    restore,
    destroy: () => {
      if (destroyed) {
        return
      }

      destroyed = true
      paused = true
      pendingRefreshId = undefined
      resizeObserver?.disconnect()
      fontSet?.removeEventListener?.("loadingdone", onFontsLoaded)
      element.innerHTML = source
    },
  }
}
