# Contributing to Clampy

## Run the demo

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `/demo/` on the local URL that Vite prints. Run `pnpm demo:build` to build the static demo, or `pnpm docs` to generate the API reference in `docs/`.

## Run the checks

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm exec playwright test
```

To check the npm package, run `pnpm pack` after building. Pass the resulting `.tgz` path to `node tools/check-package.mjs`.

Maintainers can follow the [release guide](.github/RELEASING.md) to publish to npm.
