# Contributing to Clampy

## Run the demo

Use Node.js 24.15 or later in the 24.x series and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

Open `/demo/` on the local URL that Vite prints. Run `pnpm demo:build` to build the static demo, or `pnpm docs` to generate the API reference in `packages/clampy/docs/`.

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
pnpm --dir packages/clampy exec playwright install chromium firefox webkit
pnpm --dir packages/clampy exec playwright test
```

To check the npm package, change to `packages/clampy` and run `pnpm pack` after building. Pass the resulting `.tgz` path to `node tools/check-package.mjs`.

Maintainers can follow the [release guide](.github/RELEASING.md) to publish to npm.

## Workspace commands

Run `pnpm build` for all projects. To build a single project with its local
dependencies, use `pnpm --filter "@clampy-js/react-clampy..." build` or
`pnpm --filter "clampy-js.github.io..." build`. Run package-specific commands
with `pnpm --dir packages/react test` or `pnpm --dir apps/website develop`.
Use the root lockfile for all dependency changes.

## Imported projects

The migration imported source snapshots from the following repositories.
Their earlier commit history remains in the original repositories.

| Directory | Original repository | Revision |
| --- | --- | --- |
| packages/vue | vue-clampy | [3d8e369](https://github.com/clampy-js/vue-clampy/tree/3d8e3691ad3380aac5a58002decc404b9fd924d5) |
| packages/react | react-clampy | [ef509f2](https://github.com/clampy-js/react-clampy/tree/ef509f2e0259c28cee4efbd954a326586a1480c7) |
| packages/angular | ngx-clampy | [aaaefee](https://github.com/clampy-js/ngx-clampy/tree/aaaefeefde39947b70850dbf9266f6a3c0b2076f) |
| apps/website | clampy-js.github.io (develop) | [8ffa5d5](https://github.com/clampy-js/clampy-js.github.io/tree/8ffa5d582aaea6fa6887c8d8c27d1c21ef4a7b38) |
