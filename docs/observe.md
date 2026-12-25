# `observeClamp`

`observeClamp` keeps a clamped element up to date when its width changes or a
web font finishes loading. It always reflows from the element's original
`innerHTML`, so a resize never truncates an already-truncated result.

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
  teardown(() => observer.destroy())
}
```

The initial call clamps synchronously and invokes `onChange` with an
`IClampReport`. The callback runs again after a width change or a completed
font load. `refresh()` resumes observation, restores the source, reclamps, and
returns the new report. `restore()` pauses automatic updates until the next
`refresh()`. `destroy()` disconnects the observers, removes the font listener,
and restores the source.

`observeClamp` uses `ResizeObserver` and `document.fonts` when available. In a
browser without either API, the initial clamp and the explicit `refresh()` and
`restore()` methods still work. Changes to content or styles made after setup
should be followed by `refresh()` so the observer's captured source remains
the source of truth.
