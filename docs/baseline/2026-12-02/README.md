# Baseline 2026-12-02

The "before" side of the [Figma update](../../figma-update-workflow.md): the library as it was before the tokens sync to the new Figma file (`v85quD774pp0PKYMRdMVb7`).

## What is committed

- `tokens.before.css`: `npm run build -w @codechem/tokens` output from `main` at `089155c`. The token review (Step 1) diffs against this file, so it stays in the repo.

## What is not committed: the screenshots

The visual baseline is not stored as PNGs. It is regenerated from the commit it was taken from, which keeps about 3 MB of binaries out of the repo and lets "before" and "after" be captured on the same machine and browser.

| | |
|---|---|
| Source | tag `figma-baseline-2026-12-02`: `main` after the table and docs PRs merged and before the tokens PR (same components and tokens as `c686a5a`, where the first capture was taken) |
| Until the tag exists | commit `c686a5a` (`feature/table`), reachable through its pull request |
| Stories | every `components-<name>--all-variants` story: 23 components on 2026-12-02 |
| Files per story | `<name>.png` (as rendered) and `<name>.focus.png` (after one Tab) |
| Capture setup | `scripts/baseline-screenshots.mjs`, viewport 1200 × 800 at 2× scale, Storybook 10.6.6, Playwright 1.65.0 (Chromium 158) |

## Regenerate

Run the baseline commit's Storybook from a separate worktree, so your branch is untouched, and the screenshot script from your normal checkout (it works against any commit's Storybook):

```sh
git fetch --tags
git worktree add ../system-baseline figma-baseline-2026-12-02   # or c686a5a until the tag exists
(cd ../system-baseline && npm ci && npm run storybook -- --no-open)   # terminal 1, wait for :6006

node scripts/baseline-screenshots.mjs docs/baseline/2026-12-02         # terminal 2, from your checkout
```

Stop Storybook, then remove the worktree with `git worktree remove ../system-baseline`. PNGs under `docs/baseline/` are ignored by git, so they cannot be committed by accident.

For the Step 4 sweep, capture "after" the same way from the merged `main` into `docs/baseline/2026-12-02-after`, on the same machine, and compare the two folders file by file.
