# clampy

### Clamps an HTML element by adding ellipsis to it if the content inside is too long.
[![CI](https://github.com/clampy-js/clampy/actions/workflows/ci.yml/badge.svg)](https://github.com/clampy-js/clampy/actions/workflows/ci.yml)
[![GitHub issues](https://img.shields.io/github/issues/clampy-js/clampy.svg)](https://github.com/clampy-js/clampy/issues)
[![GitHub license](https://img.shields.io/github/license/clampy-js/clampy.svg)](https://github.com/clampy-js/clampy/blob/master/LICENSE)
[![npm](https://img.shields.io/npm/v/@clampy-js/clampy.svg)](https://www.npmjs.com/package/@clampy-js/clampy)

Clampy is a TypeScript fork of [Clamp.js](https://github.com/josephschmitt/Clamp.js). It does not support the original `useNativeClamp` or `animate` options.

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

## Contribute

See [Contributing](CONTRIBUTING.md) to run the demo or work on Clampy.

