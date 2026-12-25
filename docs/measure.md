# Measure without changing the DOM

`measureClamp` produces the same report as `clamp` while leaving the supplied
element untouched. It deep-clones the element into an invisible, offscreen
temporary container, runs `clamp` against that clone, and removes the container
before returning.

```ts
import { measureClamp } from "@clampy-js/clampy"

const summary = document.querySelector("#summary")
if (summary instanceof HTMLElement) {
  const report = measureClamp(summary, {
    clamp: "3",
    splitOnChars: [" "],
  })

  if (report.didClamp) {
    readMoreButton.hidden = false
  }
  // `summary.innerHTML` and its child nodes are unchanged.
  summary.innerHTML = report.clamped
}
```

The returned object is an `IClampReport` and always includes `didClamp`. Its
`original` and `clamped` fields are the clone's HTML, so they can be used later
to expand and collapse the original element without calling `clamp` again.

## What is preserved

- The source element, child node identities, event listeners, and layout are
  not modified.
- Class-based and inline styling is reflected in the measurement clone,
  including styles on nested elements.
- The temporary DOM is removed even if `clamp` throws.

## Limitations

Measurement requires a browser document with a `window` and a layout mount
point. The source should be attached and visible enough to have its intended
layout; detached elements and elements with zero-width layout cannot produce a
useful line measurement.

The clone is mounted outside the source's ancestor tree. Computed layout styles
and the source width are copied to compensate, but measurements can differ for
layout that depends on sibling order, ancestor-only effects not represented in
computed styles, viewport/container queries, pseudo-elements, animations, or
script-driven layout. For those cases, use `clamp` on the real element or
provide a dedicated measurement fixture.
