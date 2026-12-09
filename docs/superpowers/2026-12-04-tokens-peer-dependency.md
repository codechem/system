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
2. **`scripts/pin-tokens.mjs`:** at release, it writes `^<latest published tokens>` into `peerDependencies` instead of `dependencies`.
3. **Docs:**
   - the components README explains the single copy, the `ERESOLVE` error, and that Yarn 1 and `--legacy-peer-deps` need tokens installed explicitly;
   - the tokens README tells apps that use both packages to keep tokens at a version the components accept;
   - `docs/MAINTAINING.md` and `CLAUDE.md` describe the new release rule;
   - the version table in `docs/MAINTAINING.md` now says that below 1.0 a new token or component bumps the patch, not the minor. Under the old table a new-token release went from 0.1.0 to 0.2.0, which is outside `^0.1.0`, so `npm install` would have failed for a non-breaking change.

## Why `^` and the next release is 0.1.0

Below 1.0, `^0.0.7` accepts only 0.0.7, so the peer dependency alone would turn every tokens patch into an `ERESOLVE`. A first version of this change wrote `>=0.0.X <0.1.0` while tokens were 0.0.x to avoid that.

The team decided that the next release of both packages is 0.1.0: `main` has new tokens (PR #5, marked breaking) and new components. From 0.1.0 on, `^0.1.0` accepts every 0.1.x, so plain `^` is enough and the special 0.0.x range was removed again.

`check-token-breaking.mjs` already fails a tokens release that removes a `--cc-*` token without a breaking bump, and a breaking bump below 1.0 is a minor bump (0.1.x to 0.2.0). Every tokens version inside `^0.1.0` is therefore safe for the components. A breaking tokens release falls outside it and makes `npm install` fail until components is released against it. This relies on the new version table: under the old one, every new token would have been a minor (0.2.0) and fallen outside the range.

## Verification

- `node --test scripts/*.test.mjs` passes.
- `npm install` keeps the workspace link (`node_modules/@codechem/tokens -> ../../packages/tokens`) with no nested copy. `npm run build` and `npm run test:coverage` pass.
- `node scripts/pin-tokens.mjs` still refuses with "packages/tokens changed since tokens-v0.0.7; release tokens first", as expected after the token changes on `main`.
- **Real installs**, made with the first (0.0.x range) version of this change. They used a packed components tarball with the tokens entry rewritten, against the published tokens 0.0.6 and 0.0.7. The `^0.1.0` range behaves like the `>=0.0.6 <0.1.0` rows for 0.1.x versions:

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
- **Tokens must not be released as 0.0.8.** Components would then be published with `^0.0.8`, which accepts only 0.0.8, and every later tokens patch would cause `ERESOLVE`. The next tokens release has to be 0.1.0.
- **No release made.** The next release order is `tokens-v0.1.0` first (`main` has unreleased token changes), then `components-v0.1.0`.
