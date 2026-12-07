# Tokens as a peer dependency of components

## Goal

Fix the problem of two `@codechem/tokens` copies after a tokens-only release: an app that installs the newer tokens also gets the components' older copy, and the older copy wins.

## Cause

Components were published with `@codechem/tokens` as a regular dependency, pinned by `scripts/pin-tokens.mjs` to `^<latest published tokens>`. Below 1.0, `^0.0.7` accepts only 0.0.7.

After a tokens-only release (tokens 0.0.8, components still 0.0.7), an app that also installs `@codechem/tokens` itself gets two copies:

- 0.0.8 at the top of `node_modules`, used by the app's CSS;
- 0.0.7 nested in `@codechem/components/node_modules`, used by the components through `shared/load-tokens.ts`.

Both define the same `--cc-*` variables in `@layer cc-tokens`. The components' copy is adopted later, so its older values win, without any error. `bump-site.yml` pins the latest version of each package, so the site hits the same problem.

## Steps taken

1. **`packages/components/package.json`:**
   - moved `@codechem/tokens` from `dependencies` to `peerDependencies`;
   - also listed it in `devDependencies` (`*`), so the workspace keeps linking `packages/tokens`.
2. **`scripts/pin-tokens.mjs`:**
   - at release, it writes the peer range instead of a dependency;
   - the range comes from a new `tokensPeerRange()`: `>=0.0.X <0.1.0` while tokens are 0.0.x, `^X.Y.Z` from 0.1.0 on;
   - so components accept newer non-breaking tokens without a components release.
   - The previous hard-coded `<0.1.0` would have produced an empty range (`>=0.1.0 <0.1.0`) once tokens reach 0.1.0.
   - The script now only runs its release steps when executed directly, so the function can be imported by tests.
3. **`scripts/release-pipeline.test.mjs`:** a test for `tokensPeerRange()`, covering 0.0.x, 0.x, 1.x and invalid input.
4. **Docs:**
   - the package README explains the single copy, the `ERESOLVE` error, and that Yarn 1 and `--legacy-peer-deps` need tokens installed explicitly;
   - `docs/MAINTAINING.md` describes the new release rule;
   - its version table now says that below 1.0 a new token or component bumps the patch, not the minor. Under the old table a new-token release went from 0.1.0 to 0.2.0, which is outside `^0.1.0`, so `npm install` would have failed for a non-breaking change.

## Why this range

`check-token-breaking.mjs` already fails a tokens release that removes a `--cc-*` token without a breaking bump, and a breaking bump below 1.0 is a minor bump (0.0.x to 0.1.0). Every tokens version inside the range is therefore safe for the components. A breaking tokens release falls outside it and makes `npm install` fail until components is released against it.

## Verification

- `node --test scripts/*.test.mjs`: 33 tests pass, including the new one.
- `npm install` keeps the workspace link (`node_modules/@codechem/tokens -> ../../packages/tokens`) with no nested copy. `npm run build` and `npm run test:coverage` pass.
- `node scripts/pin-tokens.mjs` still refuses with "packages/tokens changed since tokens-v0.0.7; release tokens first", as expected after the token changes on `main`.
- **Real installs.** These used a packed components tarball with the tokens entry rewritten, against the published tokens 0.0.6 and 0.0.7:

| Components declares | App runs | Result |
|---|---|---|
| dependency `^0.0.6` (before) | `npm install <components> @codechem/tokens@0.0.7` | Two copies: 0.0.7 and a nested 0.0.6 |
| peer `>=0.0.6 <0.1.0` (after) | the same | One copy, 0.0.7 |
| peer `>=0.0.6 <0.1.0` | `npm install <components>` only | Tokens installed automatically, one copy |
| peer `^0.0.6` (strict caret) | `npm install <components> @codechem/tokens@0.0.7` | `ERESOLVE` |

## Left out

- **Changed install behaviour.** Apps with a mismatched tokens version now get `ERESOLVE` instead of a second copy. Mention it in the release notes of the next components release.
- **Yarn 1, npm 6 and `--legacy-peer-deps`** don't install peer dependencies. Apps using them must add `@codechem/tokens` themselves.
- **Other fixes considered** and not done: an automatic components release after each tokens release, and moving to 1.0.
- **No release made.** The next release order is tokens first (`main` has unreleased token changes), then components.
