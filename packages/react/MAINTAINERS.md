# Maintainer notes

## Local workflow

This package uses pnpm 10.8.1 and Node 24 in CI. From the repository root:

```bash
pnpm install
pnpm test
pnpm build
pnpm verify:package
pnpm exec playwright install chromium
pnpm test:browser
pnpm audit
```

`pnpm dev` starts the Vite demo. The library build keeps the historical public
files `dist/index.js` (CommonJS) and `dist/index.es.js` (ES module), while
React, ReactDOM, and prop-types remain peer dependencies and are externalized.

## Stage an npm release

Configure the npm trusted publisher for `clampy-js/react-clampy` with workflow
`release.yml` and environment `npm`. Leave direct `npm publish` disabled.
In GitHub, the `npm` environment allows deployments from `v*` tags only.

Merge the version change into `master`, then push a tag that matches
`package.json`, such as `v1.3.1`. GitHub Actions tests and stages the exact
archive from CI. To make it public, open **Account Settings → Staged Packages**
on npmjs.com and approve the version with 2FA.

## Audit follow-up

The test-only `parse5` finding (GHSA-wp8c-jm64-5g84 / CVE-2026-133245) was
resolved by pinning `jsdom` to 31.3.0, which brings `parse5 >=8.1.1`. The
production dependency audit is also clean (0 vulnerabilities across 9 runtime
dependencies). Keep future audit findings in the release checklist and address
them through compatible dependency updates; do not force major updates solely
to make the audit output empty.
