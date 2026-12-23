# Release Clampy

## Configure publishing once

1. In the GitHub repository settings, create an environment named `npm`. Limit deployments to tags matching `v*`. You can also require approval for the staging job.
2. In the settings for `@clampy-js/clampy` on npm, configure a [GitHub Actions trusted publisher](https://docs.npmjs.com/trusted-publishers). Set the organization to `clampy-js`, the repository to `clampy`, the workflow filename to `release.yml`, and the environment to `npm`. Leave direct `npm publish` unchecked.

The release workflow does not need an npm token.

## Publish a version

1. Set `version` in `package.json` and merge the change into `master`.
2. Tag the merged commit with `v` followed by the version. Push the tag to `clampy-js/clampy`.
3. Check the [Release workflow](https://github.com/clampy-js/clampy/actions/workflows/release.yml). It runs CI and stages the same tarball that passed the package checks.
4. On npmjs.com, open **Account Settings** → **Staged Packages**. Review the version, click **Approve**, and complete 2FA to make it public.

Check that the version is available with `npm view @clampy-js/clampy version`.
