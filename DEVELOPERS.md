# Development

## Local checks

Use the Node.js version in [.node-version](.node-version):

```sh
npm ci
npm run check
docker build --tag neverknown .
```

Edit the frontend directly in `dist/`; there is no frontend build step. The Go container server is in `docker/`. Follow [.editorconfig](.editorconfig), format Go with `gofmt`, and use the checks configured in [.trunk/trunk.yaml](.trunk/trunk.yaml).

## Glass styling

CI checks the [GlassKitPreset archive pin](glasskit-preset.json), both licences and the self-hosted stylesheet with the [pinned verifier](.github/glasskit-verifier.json).

If the CSS changes, leave the bot branch alone. Start a separate PR from clean `main`. Verify the SHA-256 of `scripts/update-subscriber.mjs` from the pinned GlassKitPreset revision, then run `node /path/to/update-subscriber.mjs write . X.Y.Z` and `npm run check`. Compare both themes at desktop and phone widths. Commit or revert the pin and stylesheet together. Keep application styles in `dist/style.css`.

## Pull requests and dependencies

Merge through an up-to-date PR with passing `verify` and CodeQL checks and resolved review discussions. CI runs application tests and builds and smoke-tests Linux/amd64 and Linux/arm64 images.

The [Renovate GitHub App](https://github.com/apps/renovate) must have repository access. [Its configuration](.github/renovate.json5) schedules weekly updates and enables auto-merge for minor, patch and digest updates after required checks pass, except dependencies in the publishing workflow. Review upstream changelogs and merge major updates and publishing-workflow updates manually. Other update types also require manual merging.

The [main](.github/main-ruleset.json) and [version-tag](.github/release-ruleset.json) rulesets record repository policy. Apply policy changes in GitHub as well; editing these files alone does not change repository settings.

## Publishing

The [Verify workflow](.github/workflows/verify.yml) publishes tested multiarch images to `ghcr.io/forbish/neverknown`:

- Successful `main` builds publish `latest` and `sha-<full-commit-sha>`.
- Version tags publish the matching numbered image and a GitHub Release containing the static site archive and SHA-256 checksum. They do not move `latest`.

Both architectures request SLSA provenance and use Docker's containerd image store. CI checks that provenance survives the saved image archive; publishing requires it on both platform receipts before promoting the combined index.

### GitHub Pages

The [NeverKnown site](https://neverknown.forb.sh/) is deployed from the
checked-in `dist/` directory after Verify succeeds on protected `main`. The
Pages job reuses that result. It skips pull requests, tag pushes and versioned
release recovery. To retry the current site, run **Verify** from `main` with
`release_tag` empty. Pages uses GitHub Actions as its source and a
`github-pages` environment restricted to `main`.

The reusable Pages workflow is an exact template copy pinned in `.github/contractor.json5`.
Review and synchronize template updates together with their recorded digest;
automatic discovery is disabled until that update path is verified.

### Numbered releases

Contractor pins the changelog helper in `.github/contractor.json5`. Update the helper and its digest together.

`package.json` is the version source. Use `patch`, `minor` or `major` as appropriate; npm also synchronizes the lockfile, page footer and `dist/version.txt`:

```sh
npm version patch --no-git-tag-version
npm run check
```

Add the user-facing changes to CHANGELOG.md in the same PR, then merge it. From the updated `main` checkout, tag that commit using the matching `vX.Y.Z` version:

```sh
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin vX.Y.Z
```

Verify requires the version in `package.json` to match the newest numbered, non-empty entry in `CHANGELOG.md`. A release tag must match that version and point to a commit reachable from `main`. The numbered release records the digest of the verified multiarch index. New releases are published as immutable and version tags cannot be moved or deleted; corrections need a new version.

For transient failures, rerun **all jobs**. Publish accepts only files from the same run attempt. To recover an existing tag with a corrected workflow, run **Verify** from `main` with `release_tag` set to that tag.

A published release is checked against the rebuilt archive and checksum without uploading anything. If a draft or numbered image already exists for an unpublished release, stop and reconcile its assets and digest before retrying. The workflow never replaces those assets on retry.

`scripts/dependency_delta.py` classifies changes for the shared dependency reader. It reports pinned container inputs, returns an empty list for known development tooling and stops on unsupported changes. It does not trigger releases.
