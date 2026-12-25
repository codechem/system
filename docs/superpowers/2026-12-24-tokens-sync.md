# Tokens sync from Figma (2026-12-24)

## Goal

Bring `packages/tokens` up to date with the new Figma file (`v85quD774pp0PKYMRdMVb7`). The designers changed the Theme Colors (brands) and Corner Radius collections and added two collections since the 0.1.x export. The release is **tokens 1.0.0**, a major (breaking) release, as decided by the senior engineer.

## Source

The variables were exported in Figma (Variables, Export, Design Tokens JSON) into `packages/tokens/figma-export/`, then copied into `src/`. The five single-mode files are all named `Mode 1.tokens*.json`. Each was matched to its collection by its `com.figma.variableId` values and checked against the variable counts read from Figma:

| Export | Collection | `src/` file |
|---|---|---|
| `Mode 1.tokens 2.json` | Primitives (170) | `primitives.tokens.json` (166 shared IDs) |
| `Mode 1.tokens.json` | Spacing (47) | `spacing.tokens.json` (47 shared) |
| `Mode 1.tokens 4.json` | Icon Size (6) | `icon-size.tokens.json` (5 shared) |
| `Mode 1.tokens 3.json` | Opacity (1), new | `opacity.tokens.json` |
| `Mode 1.tokens 5.json` | Border Width (3), new | `border-width.tokens.json` |
| `Color Tokens/Dark`, `Light` | Color Tokens | `color.tokens.json`, `color-light.tokens.json` |
| `Corner Radius/Soft`, `Sharp`, `Round` | Corner Radius | `radius-style-soft`, `-sharp`, `-round` |
| `Theme Colors/Green`, `Blue`, `Teal`, `Purple`, `Pink` | Theme Colors | `theme-colors-*` |
| `Typography/Desktop`, `Mobile` | Typography | unchanged |
| `Typography Style/*` | Typography Style | unchanged |

Removed from `src/`: `theme-colors-red`, `theme-colors-gray` (no longer in Figma) and `corner-radius.tokens.json`. Figma merged the old Corner Radius (`radius`, `round`) and Radius Style collections into one Corner Radius collection with Soft, Sharp and Round modes, so `radius` and `round` now come from the `radius-style-*` files.

## Changes in `dist/tokens.css`

**Brands (`data-cc-brand`):**
- Removed: `red`, `gray`.
- Added: `purple`, `pink` (lightest 100, light 300, main 600, dark 800, darkest 900, transparent `opacity`).
- Blue and teal now use Green's steps (100/400/600/800/900, was 100/300/500/600/800), so they are darker.

**Added tokens:** `--cc-radius-none`, `--cc-radius-xs`, `--cc-border-width-xs/sm/md`, `--cc-opacity-pressed` (0.7), `--cc-icon-xxs`, `--cc-palette-gray-725`, and `--cc-palette-yellow/purple/pink-opacity`.

**Removed token:** `--cc-badge-badge-radius`. It is kept as a deprecated alias of `--cc-radius-xs`, the same value in Soft and Sharp. In Round it becomes 4 px instead of 2 px. No component uses it.

**Changed values:**
- `--cc-radius-sm`: Soft 8 → 4 px; Round 999 px → 8 px. No component uses it.
- `--cc-radius`: now set directly per mode. The resolved value is unchanged (8 px, 0, 999 px).
- `--cc-border-focus`: was a fixed green (`green-300`, Light `green-700`). Now it is `--cc-accent-high-contrast`, so the focus ring follows the brand. In Dark that is `green-400`, a slightly different green from before.
- `--cc-status-*-transparent`: were `#ffffff`/`#000000`, an export bug; now the palette opacity colours. No component uses them yet.
- `--cc-surface-control-input`: `surface-1` → `gray-725`. Unused.
- `--cc-border-subtle`: transparent → `gray-650`. Unused.
- Light `--cc-accent-contrast`: `gray-900` → white. Used by `cc-chip` in Light only.
- `--cc-alert-*-contrast`: `text-constant-white` → `palette-white`, the same colour.

## Build changes

- `style-dictionary.config.mjs`: brand modes `gray`/`red` replaced by `purple`/`pink`.
- `resolveFigma`: a number variable scoped to `OPACITY` is a percentage in Figma (`70`). It is now divided by 100 and kept unitless. It previously became `70px`, like every other number.
- `aliases/deprecated.tokens.json`: `Badge.BadgeRadius` → `{radius-xs}`.

The 7 "token collisions" in the build log are only the file-level `$extensions` mode labels ("Mode 1", "Dark", …) of the export files colliding, not tokens.

## Renamed in the export, not in CSS

Figma renamed `Accent/Main` to `Accent/main`. The CSS name is lowercase either way (`--cc-accent-main`), so `tokens.css` did not change. But `apps/storybook/src/theme.ts` reads the raw export by its exact key for the Storybook UI theme, and threw `No colour token Accent.Main`, which left Storybook spinning. It now reads `Accent.main`. Every other key it reads still resolves. Neither the build nor the tests catch this: the error only happens when the Storybook manager loads in a browser.

## Chip: selected text in Light (review finding)

A PR review found that Light `--cc-accent-contrast` turning white made selected chips unreadable. `cc-chip` used that token for its selected label. Measured in Storybook (Light, Green brand):

| Selected chip | Before the fix | After |
|---|---|---|
| outlined | white on pale green, **1.78:1** | `text-high-emphasis`, 9.81:1 |
| filled | white on `green-400`, **2.15:1** (not in the review) | `text-high-emphasis`, 8.15:1 |

Dark is unchanged (white, 11.66:1 and 8.11:1). The new Figma Chip uses `Text/high-emphasis` for the label of every selected Filter and Input chip, never `Accent/contrast`, so the fix follows Figma: `:host([selected])` sets `--_fg: var(--cc-text-high-emphasis)`. The rest of the Chip update (strokes, fills, the deprecated `accent-light`) stays for its Step 3 PR.

Tests: the selected-filled test now expects `--cc-text-high-emphasis`. A new test checks outlined, filled and input selected chips in Light, where it differs from `--cc-accent-contrast`. The old token makes that test fail. Chip: 50 tests pass. No other component reads `--cc-accent-contrast`.

## Docs

The brand lists are updated in `packages/tokens/README.md` (Modes), `apps/storybook/src/docs/Tokens.mdx` and `web-component-library-plan.md`. The README's collection name for `data-cc-radius` is now Corner Radius.

## Verification

- `npm run build` passes.
- Components: 27 test files, 684 tests pass.
- Storybook docs tests: 12/12 pass.
- Site tests: 2/2 pass. `storybook-links.test.mjs` already failed on `main` (it expected 19 catalog entries; #21 added four). It now covers navigation drawer, table, table header and avatar. CI does not run the site tests (`release.yml` runs the script tests and the component tests only), so the failure never showed in the pipeline.
- Release script tests: 32/32 pass.
- `scripts/check-token-breaking.mjs` would pass even for a patch, because the alias keeps every `--cc-*` name. Removing the `red` and `gray` brands is breaking for anyone using them, so the release is tagged `tokens-v1.0.0` by choice. The check treats 0.1.1 → 1.0.0 as breaking, and 1.0.0 publishes under the `latest` dist-tag.

## Release order

The published components 0.1.2 declare the peer range `^0.1.1`, which does not accept 1.0.0 (npm reports a peer conflict when the two are installed together). Release in this order:

1. `tokens-v1.0.0`. The `bump-site` run it starts is expected to fail its pin step on that conflict. That does not matter, because step 2 starts another run.
2. `components-v0.1.3` straight after. `pin-tokens.mjs` sets its peer range to `^1.0.0`, and it ships the Chip fix. Without that fix, tokens 1.0.0 makes selected chips unreadable in Light.
3. The `bump-site` run for the components release sees a new tokens major, so it opens a pull request (tokens 1.0.0, components 0.1.3) instead of committing to `main`. Merge it to deploy.

From 1.0.0, every breaking token change needs a major: `isBreakingBump` only accepts a higher major number once the version is at least 1.

## Open

- The 36 deprecated aliases say "removed in the next breaking release", and 1.0.0 is one. They are **kept**: 17 components that have not been updated yet still read at least one of them (most only `--cc-typeface-typeface`; Chip, Link and Switch also read old accent names). They go once those components are updated. After 1.0.0, removing them takes a 2.0.0 release.
- `packages/tokens/figma-export/` is the raw export. It is now in `.gitignore`, so the next export can go to the same folder.
