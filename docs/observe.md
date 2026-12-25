# `observeClamp`

`observeClamp` keeps a clamped element up to date when its width, height, or
computed typography changes, or when a web font finishes loading. It always
reflows from the element's original `innerHTML`, so a resize never truncates an
already-truncated result.

```ts
import { observeClamp } from "@clampy-js/clampy"

const summary = document.querySelector("#summary")

if (summary instanceof HTMLElement) {
  const observer = observeClamp(summary, {
    clamp: "3",
    search: "binary",
    onChange(report) {
      moreButton.hidden = !report.didClamp
    },
  })

  // Stop automatic updates and show the complete source.
  showFullTextButton.addEventListener("click", () => observer.restore())

  // Resume observing and calculate a new report from the full source.
  showPreviewButton.addEventListener("click", () => observer.refresh())

  // Remove listeners and leave the element showing its complete source.
  teardown(() => observer.disconnect())
}
```

The initial call clamps synchronously and invokes `onChange` with an
`IClampReport`. The callback runs again after a size change, a computed font
change, or a completed font load. `refresh()` resumes observation, restores the
source, reclamps, and returns the new report. `restore()` pauses automatic
updates until the next `refresh()`. `disconnect()` stops the observers, removes
the font listeners, and restores the source.

`observeClamp` uses `ResizeObserver`, `MutationObserver`, and `document.fonts`
when available. In a browser without those APIs, the initial clamp and the
explicit `refresh()` and `restore()` methods still work. Changes to content
made after setup should be followed by `refresh()` so the observer's captured
source remains the source of truth.
