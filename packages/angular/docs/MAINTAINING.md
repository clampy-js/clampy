# Maintaining ngx-clampy

## Toolchain

The workspace is pinned to Node 24.15.0 in `.nvmrc` and pnpm 10.8.1 in `package.json`. Angular packages are aligned to Angular 22.3.4, Angular CLI/build 22.3.2, TypeScript 6.0.2, and ng-packagr/APF support through the maintained Angular CLI library builder (`@angular/build:library`). The demo remains in `src/`.

Use the pinned environment for local work:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build:lib
pnpm build
```

`pnpm test` runs the directive behavior test with Angular's Vitest builder. `pnpm build:lib` emits the Angular Package Format package to `dist/clampy-js/ngx-clampy`; `pnpm ng build ngx-clampy` verifies the runnable demo.

## Package and consumer verification

The package manifest under `projects/clampy-js/ngx-clampy/package.json` is the source of truth for the published library version and exports. Before release, pack the built output and inspect the tarball manifest:

```sh
pnpm pack:lib
tar -xOf clampy-js-ngx-clampy-9.0.0.tgz package/package.json
```

The manifest must report version `9.0.0`, expose the primary `.` export, and point its `types` and default export to generated files under `types/` and `fesm2022/`. Install that exact tarball into a clean Angular 22 consumer and run `ng build`; this proves the packed artifact rather than the workspace source resolves correctly.

## Release policy

9.0.0 is a separate major release from 8.0.x because the Angular peer range is now `>=22.0.0 <23.0.0`. Consumers on Angular 8–21 must migrate Angular first; do not describe this as a patch-compatible update. Keep production dependencies isolated: `@clampy-js/clampy` is a package dependency, while Angular and `element-resize-detector` remain peer dependencies.

Follow the [workspace release guide](../../../.github/RELEASING.md) to stage a verified library archive.
