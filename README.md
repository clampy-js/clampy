# clampy

### Clamps an HTML element by adding ellipsis to it if the content inside is too long.
[![CI](https://github.com/clampy-js/clampy/actions/workflows/ci.yml/badge.svg)](https://github.com/clampy-js/clampy/actions/workflows/ci.yml)
[![GitHub issues](https://img.shields.io/github/issues/clampy-js/clampy.svg)](https://github.com/clampy-js/clampy/issues)
[![GitHub license](https://img.shields.io/github/license/clampy-js/clampy.svg)](https://github.com/clampy-js/clampy/blob/master/LICENSE)
[![npm](https://img.shields.io/npm/v/@clampy-js/clampy.svg)](https://www.npmjs.com/package/@clampy-js/clampy)

Clampy is a TypeScript fork of [Clamp.js](https://github.com/josephschmitt/Clamp.js). It does not support the original `useNativeClamp` or `animate` options.

[Open the interactive playground](https://clampy-js.github.io/clampy/playground/)

## Choose native CSS or Clampy

**Use [CSS line clamping](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/line-clamp) when you only need a visual ellipsis.** The browser handles layout without JavaScript and leaves the full text in the DOM.

```css
.summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
```

### Why use Clampy?

Use Clampy when your app needs the excerpt itself, not just a shorter display:

- **Zero runtime dependencies.** The published package is self-contained and adds
  nothing to your dependency tree.
- Get both the original and truncated HTML, for example to expand and collapse an excerpt without clamping again.
- Prefer sentence or word boundaries with `splitOnChars`.
- Show a “Read more” control only when Clampy cut the text, with `reportDidClamp: true`.

In a local Chromium benchmark, clamping 2,000 words to two lines took
**2.3 ms with native CSS**, **3.0 ms with Clampy's binary search**, and
**2.39 s with Clampy's linear search**. Both Clampy modes returned the same
truncated HTML. CSS clipped the display and kept the original HTML. Run
`pnpm build && node packages/clampy/tools/benchmark-clamp.mjs` to compare the modes on your
machine.

## Install and use Clampy

```sh
pnpm add @clampy-js/clampy
```

```js
import { clamp } from '@clampy-js/clampy'

const summary = document.querySelector('#summary')
if (summary) clamp(summary, { clamp: '2' })
```

Clampy also supports `require('@clampy-js/clampy')` and a browser script tag that loads `dist/clampy.umd.js`. The script tag exposes `clampy.clamp`.

Pass `reportDidClamp: true` to include a `didClamp` boolean. It is `true` when Clampy returns changed HTML. Use it to show a “Read more” button only when the text was cut. Without this option, the response still contains only `original` and `clamped`.

```js
const { didClamp } = clamp(summary, { clamp: '2', reportDidClamp: true })
```

## Try the playground

Run `pnpm dev` from the repository and open `/demo/` on the printed URL.
Compare Clampy with CSS, resize multilingual examples, inspect the returned
HTML, and copy the JavaScript for your settings. Shared links include the
source text, so avoid sharing private content.

`pnpm demo:build` creates a static playground in `packages/clampy/dist-demo/`. Serve that
directory over HTTP at the root or a subpath.

## Keep an excerpt responsive

Use [`observeClamp`](docs/observe.md) on a dedicated element. It starts from the
initial HTML whenever the width, height, or computed typography changes, or
when fonts finish loading. If the source changes, disconnect the controller
before replacing the content and observing again.

```js
import { observeClamp } from '@clampy-js/clampy'

const controller = observeClamp(summary, {
  clamp: '3',
  boundary: 'grapheme',
  onChange: ({ didClamp }) => { readMore.hidden = !didClamp }
})
```

Call `controller.restore()` to expand and pause, `controller.refresh()` to
resume, and `controller.disconnect()` to stop observing and restore the
original HTML.

All three APIs accept [Unicode boundaries](docs/unicode.md): `grapheme` keeps
combined emoji together, while `word` and `sentence` use locale-aware breaks.
Without `Intl.Segmenter`, Clampy falls back to its legacy splitting rules.

## Clamp long plain text faster

For a plain-text element whose height cannot increase as you shorten the text, opt into binary search:

```js
clamp(summary, { clamp: '2', search: 'binary' })
```

Use the default linear search if shortening the text can make it wrap into more lines. Clampy keeps the linear search for nested content or when you pass `truncationHTML`.

## Use Clampy with React, Vue, or other frameworks

If your framework owns the children, use [`measureClamp`](docs/measure.md) on a
visible, full-length source. It measures a temporary copy and leaves the
original nodes and listeners intact. Render the returned excerpt separately.
Layouts that depend on ancestor or sibling selectors may differ from the copy.

```js
import { measureClamp } from '@clampy-js/clampy'

const { original, clamped, didClamp } = measureClamp(summary, {
  clamp: '2', boundary: 'word', locale: 'ja'
})
```

The `clamp()` function measures the DOM and rewrites the target's children.
Run it in the browser after mounting, for example in a React `useLayoutEffect`
or Vue `onMounted` hook. Give it a dedicated element referenced by a ref. Leave
that element empty in JSX or the template, and set its `textContent` from the
source in the hook before calling `clamp`.

When the source changes, restore the full text before clamping again. Keep the expand button outside the target and let the framework manage the button and its state. If you only need a visual ellipsis on framework-rendered content, use CSS line clamping instead.

## Contribute

See [Contributing](CONTRIBUTING.md) to run the demo or work on Clampy.


## Workspace

The JavaScript library lives in [packages/clampy](packages/clampy). The
[Vue](packages/vue), [React](packages/react), [Angular](packages/angular)
bindings and [website](apps/website) each have their own version and
[release process](.github/RELEASING.md). See [Contributing](CONTRIBUTING.md)
for local builds and tests.
