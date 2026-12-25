# Unicode-aware clamping

Clampy keeps its v2 behavior by default: it uses `splitOnChars` and eventually
falls back to removing one UTF-16 code unit at a time. Opt into Unicode-aware
boundaries with `boundary`:

```ts
import { clamp } from "@clampy-js/clampy"

clamp(element, {
  clamp: "3",
  boundary: "grapheme",
})
```

The supported boundary values map directly to `Intl.Segmenter` granularity:

- `grapheme` keeps emoji sequences, zero-width-joiner sequences, and combining
  marks together.
- `word` does not cut through a word. It also respects scripts such as
  Japanese that do not use spaces between words.
- `sentence` keeps a sentence together according to the selected locale.

Pass a BCP 47 locale (or locale list) when segmentation needs a specific
language:

```ts
clamp(element, {
  clamp: "2",
  boundary: "word",
  locale: "ja",
})
```

When `boundary` is present and `Intl.Segmenter` is available, it takes
precedence over `splitOnChars`. If Segmenter is unavailable, or the requested
locale cannot be constructed, Clampy falls back to the configured
`splitOnChars` behavior. If no `splitOnChars` is supplied, that fallback is the
existing default list (`.`, `-`, `–`, `—`, and space). `locale` is ignored when
no boundary is selected or when the fallback path is used.

Boundary segmentation is performed per text node, so existing HTML and
`truncationHTML` behavior are unchanged. `search: "linear"` and
`search: "binary"` both honor the selected boundaries; binary search remains
available for long plain-text nodes. `Intl.Segmenter` is a browser/runtime API,
not a package dependency, so applications targeting older browsers should
provide a runtime with Segmenter support or rely on the documented legacy
fallback.
