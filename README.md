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

## Run the demo and tests

Use Node.js 24 for development, as CI does. Install the pnpm version pinned in `package.json`, then run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `/demo/` on the local URL that Vite prints. Run `pnpm demo:build` to build the static demo, or `pnpm docs` to generate the API reference in `docs/`.

Run the checks with:

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm exec playwright test
```

To check the package that npm will receive, run `pnpm pack` after building. Pass the resulting `.tgz` path to `node tools/check-package.mjs`.

## Publish a release

1. In the GitHub repository settings, create an environment named `npm`. You can require approval before the publish job runs.
2. In the npm package settings, configure a [trusted publisher](https://docs.npmjs.com/trusted-publishers) for `clampy-js/clampy`. Use the workflow filename `release.yml` and the environment name `npm`.
3. Update `version` in `package.json` and merge the release commit. Tag that commit with `v` followed by the same version, then push the tag to `clampy-js/clampy`.

The release workflow runs the checks and publishes the tested archive. It does not need an npm token.


