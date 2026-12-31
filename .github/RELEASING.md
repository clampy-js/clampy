# Independent releases

Use Node 24 and pnpm 10.8.1 from the workspace root. Choose one project,
bump its own package.json version and run `pnpm install`. Commit the manifest
and lockfile together. Run `pnpm build` and `pnpm test` before tagging.

| Project | Manifest | Tag prefix |
| --- | --- | --- |
| JS | packages/clampy/package.json | clampy-v (also v) |
| Vue | packages/vue/package.json | vue-v |
| React | packages/react/package.json | react-v |
| Angular | packages/angular/package.json | angular-v |
| Website | apps/website/package.json | website-v |

For Angular, also bump `packages/angular/projects/clampy-js/ngx-clampy/package.json`.
Append the exact version to the prefix. For example, after merging a React
bump to 1.3.2, tag that commit with `git tag react-v1.3.2` and push only that
tag with `git push origin react-v1.3.2`. Never reuse a published version.
Check a tag locally using `node tools/release-tag.mjs react-v1.3.2`.

Each consumer pins its supported core version. pnpm links a matching workspace
version locally and installs other versions from npm. After a core bump,
publish core first, then update each consumer when ready. A consumer release
does not publish its dependencies.

## npm

Configure the GitHub environment `npm` to accept the five library tag patterns
above (each prefix followed by *). Configure a trusted publisher on each npm
package for organization `clampy-js`, repository `clampy`, workflow
`release.yml` and environment `npm`. Leave direct publishing unchecked.
Disable legacy release triggers when switching over.

The release workflow validates the version, runs CI for the selected project
and stages its tested archive. Review and approve it under Account Settings →
Staged Packages on npmjs.com and complete 2FA. Verify with
`npm view <package-name> version`.

## Website

A website tag builds a static artifact even with deployment disabled.
To enable deployment, create a write-enabled deploy key on
`clampy-js/clampy-js.github.io`, put its private key in the `website`
environment secret `WEBSITE_DEPLOY_KEY` in this repository, restrict the
environment to `website-v*` tags and set repository variable
`PAGES_DEPLOY_ENABLED=true`. The first enabled release creates
`monorepo-pages` in the website repository. Select that branch and its root
in the target repository's Pages settings. Verify the domain and disable the
previous deploy workflow there. The playground remains in this repository.
