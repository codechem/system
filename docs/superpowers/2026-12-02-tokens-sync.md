# Tokens sync to the new Figma file

## Goal

Step 1 of [the Figma update workflow](../figma-update-workflow.md): bring `@codechem/tokens` in line with the variables of the new Figma file `v85quD774pp0PKYMRdMVb7` ("CC External Design System"), on its own branch (`tokens/external-design-system`, cut from `main`) and without touching component code. The comparison side is `docs/baseline/2026-12-02/tokens.before.css` from Step 0.

## What changed in Figma

The new file is a copy of the old one (`K7Z7bb2IjqiyDjik5qjEoN`): page ids and variable ids are the same, which made it possible to map every renamed variable by id.

- Six collections keep their names. Primitives gained 18 variables (gray steps 150/250/350/650/850, more gray `-opacity-50` steps, `transparent`, `yellow/250`, teal and cyan `opacity`). Color Tokens gained a **Light** mode and renamed its accent, alert and status scales from light/dark/lightest/shade to highest/high/low/lowest contrast. Typography renamed `Typeface/typeface` to `Typeface/font-family`, now an alias of Typography Style. Corner Radius `radius` now aliases Radius Style `radius-sm`. Spacing and Icon Size are unchanged.
- Three collections are new: **Theme Colors** (Green, Blue, Teal, Gray, Red; the six `Brand/*` colours that Accent now points at), **Radius Style** (Soft, Sharp, Round: `radius-sm`, `radius-lg`, `Badge/BadgeRadius`) and **Typography Style** (seven fonts: `font-family`).
- Ignored: the "Tereza's glupost" colour mode is skipped in the export (no file for it in `src`, so it is never built); it duplicates Light and should be deleted in Figma. The "Test" page is out of the triage (test data, decided 2026-12-02).
- Gone from the file: `Surface/surface-black`. It was never in our exports, so no local token is removed.

## What changed in the repo

- `packages/tokens/src`: the designer's exports, renamed to stable file names, one file per mode: `primitives`, `color` (Dark), `color-light`, `typography-desktop`, `typography-mobile`, `corner-radius`, `theme-colors-<mode>` ×5, `radius-style-<mode>` ×3, `typography-style-<mode>` ×7. `spacing` and `icon-size` are unchanged and were kept.
- `packages/tokens/aliases/deprecated.tokens.json` (new): the 36 deprecated names, 35 aliases (old name → new name) plus the `accent-light` literal. Kept out of `src` so `src` stays pure Figma export; the config lists the file explicitly (`defaultSources`), so it is built even though the config reads `src` by directory.
- `style-dictionary.config.mjs`: builds the default mode of every collection plus the aliases into `:root`; lists the other modes and their selectors; formats the new `font-family` token like `Typeface` used to be, and leaves references unquoted.
- `scripts/build-modes.mjs` (new, run by `npm run build`): builds each non-default mode against the defaults and appends it to `dist/tokens.css` as an override block. Collision warnings are silenced there because overriding the defaults is the point; broken references still fail the build.
- `packages/tokens/README.md`: Modes and Deprecated names sections; the token table and the example use the new names.
- `web-component-library-plan.md`: the mode decision in Phase 2, and open question 4 answered.
- Storybook (`apps/storybook`), because it reads the tokens directly:
  - `src/theme.ts` read `Accent.main` and `Accent.light` from `color.tokens.json`. The new export has `Accent.Main` and no `Accent.light`, which crashed every Storybook page. It now reads `Accent.Main`, and the sidebar's selected item uses `Accent/high contrast` (the text role from the `accent-light` remap rule). A missing path now fails with a clear message.
  - `src/tokens.ts` (the Tokens page) parsed every `--cc-*` line in `tokens.css`, so the last mode block won and 88 tokens showed a non-default value (Light background, Teal brand, Quicksand, Round radius). It now reads only the default `:root` block, keeps the deprecated names for resolving references, and leaves them off the page.
  - `src/docs/Tokens.mdx`: a Modes section, the default modes named in the intro, and `--cc-typeface-font-family` instead of the old name. `.storybook/preview-head.html` uses the new name too.
  - `.storybook/preview.ts`: a toolbar switcher with Radius and Font menus (Theme and Brand were built too, then hidden on 2026-12-03 until the components support them; see Triage notes). It sets the `data-cc-*` attributes on the preview's `<html>`, through a decorator for stories and the globals channel for MDX pages (which run no decorators). The default value removes the attribute.

## Decisions (2026-12-02)

- **Renames map by binding**, that is by Figma variable id, not by hex. Where the variable kept its id but changed colour, the old name follows the new colour.
- **Exception, `alert-info-dark` and `alert-success-dark` (review, 2026-12-02):** alias to `alert-info-low-contrast` and `alert-success-low-contrast`, not `lowest-contrast`. Figma reused those two variable ids for a different tier, so id matching picked the wrong one. The new Alert component binds its subtle background to `*/low contrast` in all four families, and those values equal the old "dark" colours (error #7d2525, warning #73410f, info #2a4b78, success #005c39). Nothing in Alert binds `lowest-contrast`. All four alert families now map the same way.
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

  The Typography collection still has its Desktop and Mobile modes in the new file (neither was dropped). Desktop is built into `:root`; Mobile is exported to `src/typography-mobile.tokens.json` but not built, as before this update, so it has no attribute yet.

- **`--cc-typeface-font-family` is the canonical font token.** It is what Figma text styles bind and what components use. `--cc-font-family` is its source, the Typography Style value that `data-cc-font` switches; use it only to set the family, not to read it.

## The CSS diff (default `:root`, against `tokens.before.css`)

The full old → new table, with Dark and Light values for every token, is in [the token mapping](2026-12-02-token-mapping.md).

357 tokens before, 434 after (398 new-file tokens plus 36 deprecated names). **Summary: unchanged 312, renamed 36, changed 9, added 42, removed 0.**

| Class | Count | Consequence |
|---|---|---|
| Value change | 9: 4 real, 5 re-pointed to a new token with the same resolved value | Components need no code change; listed below |
| Added | 42 | Optional; components adopt them in Step 3 only where their Figma binding changed |
| Renamed | 36 | 35 old names kept as deprecated aliases of the new ones; `accent-light` kept as a deprecated literal (see Decisions) |
| Removed | 0 | `Surface/surface-black` left the Figma file but was never exported |

### Value changes that show

| Token | Before | After | Cause |
|---|---|---|---|
| `--cc-radius` | 4px | 8px | now `radius-sm` of Radius Style (Soft) |
| `--cc-accent-transparent`, `--cc-alert-success-transparent`, `--cc-palette-green-opacity` | green at 60 % | green at 50 % | new value in Figma |

Re-pointed with the same value: `accent-main` (now `brand-main`) and the four `alert-*-contrast` (now `text-constant-white`).

### Renamed (old → new)

All keep their value: `accent-light` → none, kept as the literal #4ad99b and remapped per component in Step 3; `accent-dark/shade` → `accent-low/lowest-contrast`; `alert-<kind>-lightest/light/dark` → `-highest/high/low-contrast` for all four kinds; `status-<colour>-light/dark` → `-high/low-contrast` for all ten colours; `typeface-typeface` → `typeface-font-family`.

### Added

`brand-*` (6), `radius-sm`, `radius-lg` (the 8px token that `<cc-table-header>` and `<cc-table>` approximate with `--cc-unit-1x`), `badge-badge-radius`, `font-family`, 18 palette steps, `border-subtle`, `shadow-default`, `surface-surface-floating`, `surface-control-input`, `text-inverse`, `text-inverse-low-emphasis`, `text-constant-black`, `text-constant-white`, `accent-highest-contrast`, `accent-high-contrast`, and the four `alert-*-lowest-contrast` steps.

## Consumers of renamed tokens

101 uses in `packages/components/src` and `apps` (Storybook docs and the site), counted after merging `main` with the table and table header (2026-12-03). They all still resolve through the aliases; each is a Step 2 triage entry and should move to the new name in its component's Step 3.

- `--cc-accent-light` (literal; remap by role in Step 3: fills → `accent-low-contrast`, text/icons → `accent-high-contrast`, link underline → `accent-highest-contrast`): 22 uses in 17 files
  - `apps/storybook/.storybook/preview.ts` (1)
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
- `--cc-alert-info-dark` → `--cc-alert-info-low-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-success-lightest` → `--cc-alert-success-highest-contrast`: 0 uses in 0 files
- `--cc-alert-success-light` → `--cc-alert-success-high-contrast`: 1 uses in 1 files
  - `packages/components/src/alert/cc-alert.ts` (1)
- `--cc-alert-success-dark` → `--cc-alert-success-low-contrast`: 1 uses in 1 files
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
- `--cc-typeface-typeface` → `--cc-typeface-font-family`: 33 uses in 28 files
  - `apps/site/src/pages/index.astro` (1)
  - `apps/storybook/src/docs/GettingStarted.mdx` (1)
  - `apps/storybook/src/docs/StylingAndTheming.mdx` (1)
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
  - `packages/components/src/table-header/cc-table-header.stories.ts` (1)
  - `packages/components/src/table-header/cc-table-header.ts` (1)
  - `packages/components/src/table/cc-table.ts` (1)
  - `packages/components/src/text-input/cc-text-input.ts` (1)
  - `packages/components/src/textarea/cc-textarea.ts` (1)
  - `packages/components/src/tooltip/cc-tooltip.ts` (1)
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
- `removedTokens()` from `scripts/check-token-breaking.mjs`, run against `tokens.before.css`: 0 names removed, so a minor release passes the release check. `dist/tokens.css` emits 36 `Deprecated` entries (35 aliases and the `accent-light` literal); `grep -c -- '--cc-accent-dark' packages/tokens/dist/tokens.css` gives 1.
- Every old name resolves to its old value except the 4 listed above (scripted comparison of resolved values).
- Modes, checked in headless Chromium: with no attribute the defaults apply; `data-cc-theme="light"` swaps the background (the deprecated `accent-light` stays #4ad99b); `data-cc-brand="blue"` changes `accent-main` through `brand-main`; `data-cc-radius="sharp"` gives 0px; `data-cc-font="inter"` gives Inter.
- `npm run build` then component Vitest: first 507 pass, 7 fail. All 7 hard-coded the old 4px radius: `cc-chip` (input chip shape), `cc-list-item` (3 size rows), `cc-text-input` and `cc-textarea` (layout), `shared/load-tokens` (default tokens). No failure came from a renamed token.
- Those tests now read the token (decided 2026-12-02): a `tokenRadius('--cc-radius')` probe, built like each file's `tokenColor`, in the chip, list item, text input and textarea tests; `load-tokens` checks that `--cc-radius` is a non-zero pixel length and that the textarea uses it, since comparing the token to itself would not prove the sheet loaded. Only test files changed. After: `tsc` clean, 23 files, 514 tests pass. Mutation: pointing the textarea at a wrong radius fails both the textarea layout and the load-tokens test.

- Storybook: `npm run build-storybook` passes and `test:docs` passes 12/12 (before the `theme.ts` fix, all 12 failed because the preview crashed). In Chrome: Light, Blue and Sharp on the Button story apply to the canvas; Light, Teal and Inter on the Tokens docs page apply too, while the page still prints the defaults (#1a202c, #008854, `radius-sm` 8px, Kumbh Sans) and lists no deprecated names; switching back to the defaults removes every attribute. Outlined and text buttons stay green under other brands because they use the `accent-light` literal until Step 3.
- After merging `main` (table and table header, docs and baseline; 2026-12-03): no conflicts. `npm run build` and `tsc` pass; 25 files and 595 component tests pass, 51 of them `cc-table`, now running on the new tokens; `build-storybook` passes and `test:docs` 12/12; release-script tests (`node --test scripts/*.test.mjs`) 32/32. The alias grep finds all 35 aliases and the `accent-light` literal in `dist/tokens.css` (36 `Deprecated` entries), and `removedTokens()` against `tokens.before.css` finds 0.

## Left out

- **Component code.** The workflow keeps component sources out of the tokens PR; only the 7 radius assertions changed, so CI passes.
- **The site's theming lab.** The site pins the published tokens, so it can show the modes only after this release and the site bump.
- **Typography Mobile.** Still not built, as before.
- **Fonts other than Kumbh Sans** are not bundled by `@codechem/components`; `data-cc-font` only changes the family name, and consumers load the font themselves (documented in the tokens README).

## Designer questions

1. **`text-constant-black`** is `Palette/black` in Dark but `Palette/gray/900` in Light, while `text-constant-white` is pure white in both. Intended? Unused in code today.
2. **`palette-green-opacity`** changed in the file from #008653 at 0.6 to #008854 at 0.5. The lower alpha lightens the hover of every outlined and text button. Intended?

Settled during review, not questions: `radius-sm` and `radius-lg` differ only in Round (999px and 20px) and only Dialog binds `radius-lg`; `surface-floating` is the intended inverse tooltip surface (white with `Text/inverse` in Dark, near-black in Light). Earlier questions (the radius tests, `accent-light`) are answered in Verification and Decisions.

## Triage notes for Step 3

Recorded for the component owners: the Step 2 bucket and the change each component makes in Step 3.

- **Light theme and brands (checked 2026-12-03).** The tokens switch correctly, but components were built for Dark. In Light: the subtle Alert variants put fixed white text on the now-pale `*/low contrast` background (1.5–1.7:1); the navigation drawer's `accent-light` text is 1.7:1 on the light surface; outlined cyan and pink badges drop to about 2.8–3:1. Under another brand only 7 of 21 components change (those on `accent-main` / `accent-dark`); the `accent-light` users stay green until remapped. The Storybook Theme and Brand menus come back once these are fixed.
- **Already in Dark, not caused by this update:** filled status badges put white text on the light status colours (about 1.7–3:1), unchanged from the baseline.

- **`cc-tooltip` (Style tweak, Step 3):** background `palette-black` (today via the `surface-black` fallback) → `surface-surface-floating`, text `text-high-emphasis` → `text-inverse`. Kept here as a triage note; it is not a designer question.
- **`accent-light` users (Step 3):** remap by role (fills → `accent-low-contrast`, text and icons → `accent-high-contrast`, link underline → `accent-highest-contrast`).
