# Clampy-js website

This is the source branch for the Clampy-js website. It presents the library's
multiline truncation idea as a focused, interactive developer landing page
while using Vite, React, and Dart Sass for a small static build.

## Development

Requires Node 24 and pnpm 10.8.1 (the repository pins pnpm in
`package.json`). Install dependencies and start the local server with:

```sh
pnpm install
pnpm --filter @clampy-js/clampy build
pnpm develop
```

Create the production output with `pnpm build`. The generated `dist/` contains
the root page, `/generic/`, and `404.html`. The public site is hosted at
[clampy-js.github.io](https://clampy-js.github.io/).

The site follows the operating system theme by default. The header button lets
visitors switch themes and remembers their choice.

See [Deploying the website](../../.github/RELEASING.md) for the GitHub Pages rollout.
