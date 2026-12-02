# Tokens sync to the new Figma file

## Goal

Step 1 of [the Figma update workflow](../figma-update-workflow.md): bring `@codechem/tokens` in line with the variables of the new Figma file `v85quD774pp0PKYMRdMVb7` ("CC External Design System"), on its own branch (`tokens/external-design-system`, cut from `main`) and without touching component code. The comparison side is `docs/baseline/2026-12-02/tokens.before.css` from Step 0.

## What changed in Figma

The new file is a copy of the old one (`K7Z7bb2IjqiyDjik5qjEoN`): page ids and variable ids are the same, which made it possible to map every renamed variable by id.

- Six collections keep their names. Primitives gained 18 variables (gray steps 150/250/350/650/850, more gray `-opacity-50` steps, `transparent`, `yellow/250`, teal and cyan `opacity`). Color Tokens gained a **Light** mode and renamed its accent, alert and status scales from light/dark/lightest/shade to highest/high/low/lowest contrast. Typography renamed `Typeface/typeface` to `Typeface/font-family`, now an alias of Typography Style. Corner Radius `radius` now aliases Radius Style `radius-sm`. Spacing and Icon Size are unchanged.
- Three collections are new: **Theme Colors** (Green, Blue, Teal, Gray, Red; the six `Brand/*` colours that Accent now points at), **Radius Style** (Soft, Sharp, Round: `radius-sm`, `radius-lg`, `Badge/BadgeRadius`) and **Typography Style** (seven fonts: `font-family`).
- Ignored: the "Tereza's glupost" colour mode is skipped in the export (no file for it in `src`, so it is never built), and the "Test" page is out of the triage (test data, decided 2026-12-02).

## What changed in the repo

- `packages/tokens/src`: the designer's exports, renamed to stable file names, one file per mode: `primitives`, `color` (Dark), `color-light`, `typography-desktop`, `typography-mobile`, `corner-radius`, `theme-colors-<mode>` ×5, `radius-style-<mode>` ×3, `typography-style-<mode>` ×7. `spacing` and `icon-size` are unchanged and were kept.
- `packages/tokens/aliases/deprecated.tokens.json` (new): 36 deprecated aliases, old name → new name, generated from the Figma variable ids. Kept out of `src` so `src` stays pure Figma export.
- `style-dictionary.config.mjs`: builds the default mode of every collection plus the aliases into `:root`; lists the other modes and their selectors; formats the new `font-family` token like `Typeface` used to be, and leaves references unquoted.
- `scripts/build-modes.mjs` (new, run by `npm run build`): builds each non-default mode against the defaults and appends it to `dist/tokens.css` as an override block. Collision warnings are silenced there because overriding the defaults is the point; broken references still fail the build.
- `packages/tokens/README.md`: Modes and Deprecated names sections; the token table and the example use the new names.
- `web-component-library-plan.md`: the mode decision in Phase 2, and open question 4 answered.

## Decisions (2026-12-02)

- **Renames map by binding**, that is by Figma variable id, not by hex. Where the variable kept its id but changed colour, the old name follows the new colour.
- **Exception, `accent-light` (design team, 2026-12-02, final):** `--cc-accent-light` stays a deprecated *literal* `#4ad99b` (its old value) with no alias, in both themes. No single new token replaces it: in Step 3 each component remaps it by role, fills → `--cc-accent-low-contrast`, text and icons → `--cc-accent-high-contrast`, link underline → `--cc-accent-highest-contrast`. The literal is removed in the next major. This replaces the two earlier mappings (by binding to `accent-highest-contrast`, then to `accent-low-contrast`).
- **Renamed tokens keep their old name for one release** as deprecated aliases, so this is a minor release of `@codechem/tokens`; the aliases are removed in the next breaking release.
- **`--cc-radius` becomes 8px** (Soft), accepted.
- **Modes**: the default mode needs no attribute; one `data-cc-*` attribute per multi-mode collection, values are Figma mode names in kebab-case, set on `<html>`:

| Attribute | Collection | Default | Other values |
|---|---|---|---|
| `data-cc-theme` | Color Tokens | Dark | `light` |
| `data-cc-brand` | Theme Colors | Green | `blue`, `gray`, `red`, `teal` |
| `data-cc-radius` | Radius Style | Soft | `sharp`, `round` |
| `data-cc-font` | Typography Style | Kumbh Sans | `geist`, `ibm-plex-sans`, `inter`, `manrope`, `outfit`, `quicksand` |

  Typography's Mobile mode stays unbuilt, as before.

## The CSS diff (default `:root`, against `tokens.before.css`)

357 tokens before, 434 after (398 new-file tokens plus 36 aliases). No name was removed.

| Class | Count | Consequence |
|---|---|---|
| Value change | 6 real; 5 more re-pointed to a new token with the same resolved value | Components need no code change; listed below |
| Added | 41 | Optional; components adopt them in Step 3 only where their Figma binding changed |
| Renamed | 36 | 35 old names kept as deprecated aliases of the new ones; `accent-light` kept as a deprecated literal (see Decisions) |
| Removed | 0 | — |

### Value changes that show

| Token | Before | After | Cause |
|---|---|---|---|
| `--cc-radius` | 4px | 8px | now `radius-sm` of Radius Style (Soft) |
| `--cc-alert-info-dark` (alias of `alert-info-lowest-contrast`) | #2a4b78 | #1f406d | same |
| `--cc-alert-success-dark` (alias of `alert-success-lowest-contrast`) | #005c39 | #004d30 | same |
| `--cc-accent-transparent`, `--cc-alert-success-transparent`, `--cc-palette-green-opacity` | green at 60 % | green at 50 % | new value in Figma |

Re-pointed with the same value: `accent-main` (now `brand-main`) and the four `alert-*-contrast` (now `text-constant-white`).

### Renamed (old → new)

All keep their value except the two marked above: `accent-light` → none, kept as the literal #4ad99b and remapped per component in Step 3; `accent-dark/shade` → `accent-low/lowest-contrast`; `alert-<kind>-lightest/light` → `-highest/high-contrast` and `alert-<kind>-dark` → `-low-contrast` (error, warning) or `-lowest-contrast` (info, success); `status-<colour>-light/dark` → `-high/low-contrast` for all ten colours; `typeface-typeface` → `typeface-font-family`.

### Added

`brand-*` (6), `radius-sm`, `radius-lg` (the 8px token that `<cc-table-header>` and `<cc-table>` approximate with `--cc-unit-1x`), `badge-badge-radius`, `font-family`, 18 palette steps, `border-subtle`, `shadow-default`, `surface-surface-floating`, `surface-control-input`, `text-inverse`, `text-inverse-low-emphasis`, `text-constant-black`, `text-constant-white`, `accent-high-contrast`, and the new `lowest-contrast` (error, warning) and `low-contrast` (info, success) alert steps.

## Consumers of renamed tokens

98 uses in `packages/components/src` and `apps` (Storybook docs and the site). They all still resolve through the aliases; each is a Step 2 triage entry and should move to the new name in its component's Step 3.

- `--cc-alert-error-lightest` → `--cc-alert-error-highest-contrast`: 0 uses in 0 files
- `--cc-alert-error-light` → `--cc-alert-error-high-contrast`: 6 uses in 5 files
  - `packages/components/src/alert/cc-alert.ts` (1)
  - `packages/components/src/button/cc-button.test.ts` (1)
  - `packages/components/src/button/cc-button.ts` (2)
  - `packages/components/src/text-input/cc-text-input.test.ts` (1)
  - `packages/components/src/text-input/cc-text-input.ts` (1)
- `--cc-alert-error-dark` → `--cc-alert-error-low-contrast`: 2 uses in 2 files
  - `packages/components/src/alert/cc-alert.ts` (1)
  - `packages/components/src/button/cc-button.ts` (1)
- `--cc-alert-warning-lightest` → `--cc-alert-warning-highest-contrast`: 0 uses in 0 files
- `--cc-alert-warning-light` → `--cc-alert-warning-high-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-warning-dark` → `--cc-alert-warning-low-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-info-lightest` → `--cc-alert-info-highest-contrast`: 0 uses in 0 files
- `--cc-alert-info-light` → `--cc-alert-info-high-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-info-dark` → `--cc-alert-info-lowest-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-success-lightest` → `--cc-alert-success-highest-contrast`: 0 uses in 0 files
- `--cc-alert-success-light` → `--cc-alert-success-high-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-success-dark` → `--cc-alert-success-lowest-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-status-gray-light` → `--cc-status-gray-high-contrast`: 2 uses in 2 files
  - `packages/components/src/badge/cc-badge.test.ts` (1)
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-gray-dark` → `--cc-status-gray-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-purple-light` → `--cc-status-purple-high-contrast`: 2 uses in 2 files
  - `packages/components/src/badge/cc-badge.test.ts` (1)
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-purple-dark` → `--cc-status-purple-low-contrast`: 2 uses in 2 files
  - `packages/components/src/badge/cc-badge.test.ts` (1)
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-blue-light` → `--cc-status-blue-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-blue-dark` → `--cc-status-blue-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-cyan-light` → `--cc-status-cyan-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-cyan-dark` → `--cc-status-cyan-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-teal-light` → `--cc-status-teal-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-teal-dark` → `--cc-status-teal-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-green-light` → `--cc-status-green-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-green-dark` → `--cc-status-green-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-yellow-light` → `--cc-status-yellow-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-yellow-dark` → `--cc-status-yellow-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-orange-light` → `--cc-status-orange-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-orange-dark` → `--cc-status-orange-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-red-light` → `--cc-status-red-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-red-dark` → `--cc-status-red-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-pink-light` → `--cc-status-pink-high-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-status-pink-dark` → `--cc-status-pink-low-contrast`: 1 uses in 1 files
  - `packages/components/src/badge/cc-badge.ts` (1)
- `--cc-typeface-typeface` → `--cc-typeface-font-family`: 31 uses in 26 files
  - `apps/site/src/pages/index.astro` (1)
  - `apps/storybook/src/docs/GettingStarted.mdx` (1)
  - `apps/storybook/src/docs/StylingAndTheming.mdx` (1)
  - `apps/storybook/src/docs/Tokens.mdx` (1)
  - `apps/storybook/src/docs/docs.css` (3)
  - `packages/components/src/accordion/cc-accordion.ts` (1)
  - `packages/components/src/alert/cc-alert.ts` (1)
  - `packages/components/src/avatar/cc-avatar.ts` (1)
  - `packages/components/src/badge/cc-badge.ts` (1)
  - `packages/components/src/button/cc-button.ts` (1)
  - `packages/components/src/calendar/cc-calendar.ts` (3)
  - `packages/components/src/checkbox/cc-checkbox.ts` (1)
  - `packages/components/src/chip/cc-chip.ts` (1)
  - `packages/components/src/dialog/cc-dialog.ts` (1)
  - `packages/components/src/link/cc-link.ts` (1)
  - `packages/components/src/list-item/cc-list-item.ts` (1)
  - `packages/components/src/navigation-drawer/cc-navigation-drawer.ts` (2)
  - `packages/components/src/number-input-stepper/cc-number-input-stepper.ts` (1)
  - `packages/components/src/pagination/cc-pagination.ts` (1)
  - `packages/components/src/radio/cc-radio.ts` (1)
  - `packages/components/src/search-bar/cc-search-bar.ts` (1)
  - `packages/components/src/switch/cc-switch.ts` (1)
  - `packages/components/src/tab/cc-tab.ts` (1)
  - `packages/components/src/text-input/cc-text-input.ts` (1)
  - `packages/components/src/textarea/cc-textarea.ts` (1)
  - `packages/components/src/tooltip/cc-tooltip.ts` (1)
- `--cc-accent-light` (literal; remap by role in Step 3: fills → `accent-low-contrast`, text/icons → `accent-high-contrast`, link underline → `accent-highest-contrast`): 21 uses in 16 files
  - `apps/storybook/src/docs/StylingAndTheming.mdx` (1)
  - `apps/storybook/src/docs/docs.css` (1)
  - `packages/components/src/button/cc-button.test.ts` (1)
  - `packages/components/src/button/cc-button.ts` (2)
  - `packages/components/src/checkbox/cc-checkbox.test.ts` (1)
  - `packages/components/src/checkbox/cc-checkbox.ts` (1)
  - `packages/components/src/chip/cc-chip.test.ts` (1)
  - `packages/components/src/chip/cc-chip.ts` (1)
  - `packages/components/src/link/cc-link.test.ts` (1)
  - `packages/components/src/link/cc-link.ts` (2)
  - `packages/components/src/navigation-drawer/cc-navigation-drawer.test.ts` (1)
  - `packages/components/src/navigation-drawer/cc-navigation-drawer.ts` (2)
  - `packages/components/src/radio/cc-radio.test.ts` (1)
  - `packages/components/src/radio/cc-radio.ts` (1)
  - `packages/components/src/tab/cc-tab.test.ts` (2)
  - `packages/components/src/tab/cc-tab.ts` (2)
- `--cc-accent-dark` → `--cc-accent-low-contrast`: 8 uses in 7 files
  - `apps/storybook/src/docs/StylingAndTheming.mdx` (1)
  - `packages/components/src/button/cc-button.ts` (1)
  - `packages/components/src/checkbox/cc-checkbox.ts` (1)
  - `packages/components/src/chip/cc-chip.test.ts` (2)
  - `packages/components/src/chip/cc-chip.ts` (1)
  - `packages/components/src/switch/cc-switch.test.ts` (1)
  - `packages/components/src/switch/cc-switch.ts` (1)
- `--cc-accent-shade` → `--cc-accent-lowest-contrast`: 1 uses in 1 files
  - `apps/storybook/src/docs/StylingAndTheming.mdx` (1)

## Verification

- `npm run build -w @codechem/tokens` passes, no broken references. The 6 "token collisions" are each file's `$extensions.modeName`, the same cause as the 2 the old build reported.
- `removedTokens()` from `scripts/check-token-breaking.mjs`, run against `tokens.before.css`: 0 names removed, so a minor release passes the release check.
- Every old name resolves to its old value except the 6 listed above (scripted comparison of resolved values).
- Modes, checked in headless Chromium: with no attribute the defaults apply; `data-cc-theme="light"` swaps the background (the deprecated `accent-light` stays #4ad99b); `data-cc-brand="blue"` changes `accent-main` through `brand-main`; `data-cc-radius="sharp"` gives 0px; `data-cc-font="inter"` gives Inter.
- `npm run build` then component Vitest: first 507 pass, 7 fail. All 7 hard-coded the old 4px radius: `cc-chip` (input chip shape), `cc-list-item` (3 size rows), `cc-text-input` and `cc-textarea` (layout), `shared/load-tokens` (default tokens). No failure came from a renamed token.
- Those tests now read the token (decided 2026-12-02): a `tokenRadius('--cc-radius')` probe, built like each file's `tokenColor`, in the chip, list item, text input and textarea tests; `load-tokens` checks that `--cc-radius` is a non-zero pixel length and that the textarea uses it, since comparing the token to itself would not prove the sheet loaded. Only test files changed. After: `tsc` clean, 23 files, 514 tests pass. Mutation: pointing the textarea at a wrong radius fails both the textarea layout and the load-tokens test.

## Left out

- **Component code.** The workflow keeps component sources out of the tokens PR; only the 7 radius assertions changed, so CI passes.
- **The site's theming lab.** The site pins the published tokens, so it can show the modes only after this release and the site bump.
- **Typography Mobile.** Still not built, as before.
- **Fonts other than Kumbh Sans** are not bundled by `@codechem/components`; `data-cc-font` only changes the family name.

## Open questions

1. ~~The 7 failing tests assert a literal 4px.~~ Answered: updated in this PR to read the token.
2. ~~`accent-light` mapping.~~ Answered (2026-12-02, final): deprecated literal #4ad99b, remapped by role per component in Step 3 (see Decisions). This also avoids the contrast drop an alias to `accent-low-contrast` would have caused (about 2:1 for text against the page background).
3. For designers: Status `transparent` tokens are opaque white (black in Light), which their name does not suggest. Unchanged from before; noted only.
