# Contributing to Clampy

## Run the demo

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `/demo/` on the local URL that Vite prints. Run `pnpm demo:build` to build the static demo, or `pnpm docs` to generate the API reference in `docs/`.

### Publish playground changes

GitHub Pages serves the repository root from `master`. After changing `demo/`,
the logo, or library code used by the playground, run `pnpm demo:pages` and
commit the regenerated `playground/` directory, including removed assets. Edit
the sources, not the generated files. CI rebuilds the playground and checks for
differences. Pages publishes it at
[the playground URL](https://clampy-js.github.io/clampy/playground/) when the
changes land on `master`. The `/clampy/demo/` URL redirects to the playground.

## Run the checks

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium firefox webkit
pnpm exec playwright test
```

To check the npm package, run `pnpm pack` after building. Pass the resulting `.tgz` path to `node tools/check-package.mjs`.

Maintainers can follow the [release guide](.github/RELEASING.md) to publish to npm.
