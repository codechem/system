# Token mapping: old Figma file → new Figma file

**Summary:** unchanged 312, renamed 36, changed 9, added 42, removed 0. Counted against `docs/baseline/2026-12-02/tokens.before.css` (357 tokens).

Companion to [the tokens sync write-up](2026-12-02-tokens-sync.md). Generated on 2026-12-02 from the committed exports: the old ones on `main`, the new ones in `packages/tokens/src`, and the built `packages/tokens/dist/tokens.css`. Colours are the final resolved values, after following every `var()` reference.

## How the mapping was decided

1. **By Figma variable ID (binding).** The new file is a copy of the old one, so a renamed variable keeps its ID. Each old token name was matched to the variable with the same ID in the new export. This is how a Figma component bound to the old variable now looks, so code follows design.
2. **Checked against the colours.** For every match, the old colour was compared with the new one. Where they differ, the row below says so.
3. **Exceptions.** `alert-info-dark` and `alert-success-dark` follow the new Alert component instead of their variable ID: Figma reused those two IDs for a different tier, while the Alert component binds its subtle background to `*/low contrast` in all four families, which keeps the old "dark" colours. `accent-light` follows neither and stays a deprecated literal, by design decision (see the first table).
4. **Old names stay for one release.** 35 renamed tokens keep their old CSS name as a deprecated alias of the new one, and `accent-light` stays as a deprecated literal with its old colour (`packages/tokens/aliases/deprecated.tokens.json`), so no consumer breaks. They go in the next breaking release.

"Before" is the old value in the default (Dark) theme. "Dark" and "Light" are the new values. Light did not exist before.

## Renamed tokens (36)

| Old CSS name | New CSS name | Figma variable (old → new) | Mapped by | Before | Dark | Light | Colour changed |
|---|---|---|---|---|---|---|---|
| `--cc-accent-dark` | `--cc-accent-low-contrast` | Accent/dark → Accent/low contrast | Binding (same Figma variable ID) | `#005c39` | `#005c39` | `#25c986` | no |
| `--cc-accent-light` | — (no alias) | Accent/light → (variable now Accent/highest contrast) | Design decision: deprecated literal | `#4ad99b` | `#4ad99b` | `#4ad99b` | no |
| `--cc-accent-shade` | `--cc-accent-lowest-contrast` | Accent/shade → Accent/lowest contrast | Binding (same Figma variable ID) | `#004d30` | `#004d30` | `#b5f3d3` | no |
| `--cc-alert-error-dark` | `--cc-alert-error-low-contrast` | Alert/error/dark → Alert/error/low contrast | Binding (same Figma variable ID) | `#7d2525` | `#7d2525` | `#f8b3b3` | no |
| `--cc-alert-error-light` | `--cc-alert-error-high-contrast` | Alert/error/light → Alert/error/high contrast | Binding (same Figma variable ID) | `#f8b3b3` | `#f8b3b3` | `#9b2c2c` | no |
| `--cc-alert-error-lightest` | `--cc-alert-error-highest-contrast` | Alert/error/lightest → Alert/error/highest contrast | Binding (same Figma variable ID) | `#fbdede` | `#fbdede` | `#571418` | no |
| `--cc-alert-info-dark` | `--cc-alert-info-low-contrast` | Alert/info/dark → Alert/info/low contrast | Alert component binding (ID reused in Figma) | `#2a4b78` | `#2a4b78` | `#9cd3f7` | no |
| `--cc-alert-info-light` | `--cc-alert-info-high-contrast` | Alert/info/light → Alert/info/high contrast | Binding (same Figma variable ID) | `#9cd3f7` | `#9cd3f7` | `#2f5b92` | no |
| `--cc-alert-info-lightest` | `--cc-alert-info-highest-contrast` | Alert/info/lightest → Alert/info/highest contrast | Binding (same Figma variable ID) | `#cae8fa` | `#cae8fa` | `#1f406d` | no |
| `--cc-alert-success-dark` | `--cc-alert-success-low-contrast` | Alert/success/dark → Alert/success/low contrast | Alert component binding (ID reused in Figma) | `#005c39` | `#005c39` | `#85e6b7` | no |
| `--cc-alert-success-light` | `--cc-alert-success-high-contrast` | Alert/success/light → Alert/success/high contrast | Binding (same Figma variable ID) | `#85e6b7` | `#85e6b7` | `#007247` | no |
| `--cc-alert-success-lightest` | `--cc-alert-success-highest-contrast` | Alert/success/lightest → Alert/success/highest contrast | Binding (same Figma variable ID) | `#b5f3d3` | `#b5f3d3` | `#004d30` | no |
| `--cc-alert-warning-dark` | `--cc-alert-warning-low-contrast` | Alert/warning/dark → Alert/warning/low contrast | Binding (same Figma variable ID) | `#73410f` | `#73410f` | `#edc888` | no |
| `--cc-alert-warning-light` | `--cc-alert-warning-high-contrast` | Alert/warning/light → Alert/warning/high contrast | Binding (same Figma variable ID) | `#edc888` | `#edc888` | `#8e520e` | no |
| `--cc-alert-warning-lightest` | `--cc-alert-warning-highest-contrast` | Alert/warning/lightest → Alert/warning/highest contrast | Binding (same Figma variable ID) | `#f7e5c6` | `#f7e5c6` | `#5c2717` | no |
| `--cc-status-blue-dark` | `--cc-status-blue-low-contrast` | Status/blue/dark → Status/blue/low contrast | Binding (same Figma variable ID) | `#1f406d` | `#1f406d` | `#6fbcf3` | no |
| `--cc-status-blue-light` | `--cc-status-blue-high-contrast` | Status/blue/light → Status/blue/high contrast | Binding (same Figma variable ID) | `#6fbcf3` | `#6fbcf3` | `#2f5b92` | no |
| `--cc-status-cyan-dark` | `--cc-status-cyan-low-contrast` | Status/cyan/dark → Status/cyan/low contrast | Binding (same Figma variable ID) | `#065261` | `#065261` | `#4ed5ec` | no |
| `--cc-status-cyan-light` | `--cc-status-cyan-high-contrast` | Status/cyan/light → Status/cyan/high contrast | Binding (same Figma variable ID) | `#4ed5ec` | `#4ed5ec` | `#08778e` | no |
| `--cc-status-gray-dark` | `--cc-status-gray-low-contrast` | Status/gray/dark → Status/gray/low contrast | Binding (same Figma variable ID) | `#2d3748` | `#2d3748` | `#cbd5e0` | no |
| `--cc-status-gray-light` | `--cc-status-gray-high-contrast` | Status/gray/light → Status/gray/high contrast | Binding (same Figma variable ID) | `#a0aec0` | `#a0aec0` | `#2d3748` | no |
| `--cc-status-green-dark` | `--cc-status-green-low-contrast` | Status/green/dark → Status/green/low contrast | Binding (same Figma variable ID) | `#004d30` | `#004d30` | `#4ad99b` | no |
| `--cc-status-green-light` | `--cc-status-green-high-contrast` | Status/green/light → Status/green/high contrast | Binding (same Figma variable ID) | `#4ad99b` | `#4ad99b` | `#007247` | no |
| `--cc-status-orange-dark` | `--cc-status-orange-low-contrast` | Status/orange/dark → Status/orange/low contrast | Binding (same Figma variable ID) | `#5c2717` | `#5c2717` | `#e8a450` | no |
| `--cc-status-orange-light` | `--cc-status-orange-high-contrast` | Status/orange/light → Status/orange/high contrast | Binding (same Figma variable ID) | `#e8a450` | `#e8a450` | `#963e1e` | no |
| `--cc-status-pink-dark` | `--cc-status-pink-low-contrast` | Status/pink/dark → Status/pink/low contrast | Binding (same Figma variable ID) | `#61224d` | `#61224d` | `#f687b3` | no |
| `--cc-status-pink-light` | `--cc-status-pink-high-contrast` | Status/pink/light → Status/pink/high contrast | Binding (same Figma variable ID) | `#f687b3` | `#f687b3` | `#a42f78` | no |
| `--cc-status-purple-dark` | `--cc-status-purple-low-contrast` | Status/purple/dark → Status/purple/low contrast | Binding (same Figma variable ID) | `#3c2e6b` | `#3c2e6b` | `#d3bdf3` | no |
| `--cc-status-purple-light` | `--cc-status-purple-high-contrast` | Status/purple/light → Status/purple/high contrast | Binding (same Figma variable ID) | `#ba9dec` | `#ba9dec` | `#6447b4` | no |
| `--cc-status-red-dark` | `--cc-status-red-low-contrast` | Status/red/dark → Status/red/low contrast | Binding (same Figma variable ID) | `#571418` | `#571418` | `#f59090` | no |
| `--cc-status-red-light` | `--cc-status-red-high-contrast` | Status/red/light → Status/red/high contrast | Binding (same Figma variable ID) | `#ef6c6c` | `#ef6c6c` | `#9b2c2c` | no |
| `--cc-status-teal-dark` | `--cc-status-teal-low-contrast` | Status/teal/dark → Status/teal/low contrast | Binding (same Figma variable ID) | `#1d4044` | `#1d4044` | `#4fd1c5` | no |
| `--cc-status-teal-light` | `--cc-status-teal-high-contrast` | Status/teal/light → Status/teal/high contrast | Binding (same Figma variable ID) | `#4fd1c5` | `#4fd1c5` | `#285e61` | no |
| `--cc-status-yellow-dark` | `--cc-status-yellow-low-contrast` | Status/yellow/dark → Status/yellow/low contrast | Binding (same Figma variable ID) | `#64380c` | `#64380c` | `#d9c659` | no |
| `--cc-status-yellow-light` | `--cc-status-yellow-high-contrast` | Status/yellow/light → Status/yellow/high contrast | Binding (same Figma variable ID) | `#d9c659` | `#d9c659` | `#8e520e` | no |
| `--cc-typeface-typeface` | `--cc-typeface-font-family` | Typeface/typeface → Typeface/font-family | Binding (same Figma variable ID) | `'Kumbh Sans', sans-serif` | `'Kumbh Sans', sans-serif` | `'Kumbh Sans', sans-serif` | no |

`accent-light` has no single new equivalent. Each component remaps it by role in Step 3:

| Role | Use |
|---|---|
| Fills | `--cc-accent-low-contrast` |
| Text and icons | `--cc-accent-high-contrast` |
| Link underline | `--cc-accent-highest-contrast` |

## Same name, different value (9)

| CSS name | Before | Now (Dark) | Before, as written | Now, as written |
|---|---|---|---|---|
| `--cc-accent-main` | `#008854` | `#008854` | `var(--cc-palette-green-600)` | `var(--cc-brand-main)` |
| `--cc-accent-transparent` | `rgba(0, 134, 83, 0.6)` | `rgba(0, 136, 84, 0.5)` | `var(--cc-palette-green-opacity)` | `var(--cc-brand-transparent)` |
| `--cc-alert-error-contrast` | `#ffffff` | `#ffffff` | `var(--cc-palette-white)` | `var(--cc-text-constant-white)` |
| `--cc-alert-info-contrast` | `#ffffff` | `#ffffff` | `var(--cc-palette-white)` | `var(--cc-text-constant-white)` |
| `--cc-alert-success-contrast` | `#ffffff` | `#ffffff` | `var(--cc-palette-white)` | `var(--cc-text-constant-white)` |
| `--cc-alert-success-transparent` | `rgba(0, 134, 83, 0.6)` | `rgba(0, 136, 84, 0.5)` | `var(--cc-palette-green-opacity)` | `var(--cc-palette-green-opacity)` |
| `--cc-alert-warning-contrast` | `#ffffff` | `#ffffff` | `var(--cc-palette-white)` | `var(--cc-text-constant-white)` |
| `--cc-palette-green-opacity` | `rgba(0, 134, 83, 0.6)` | `rgba(0, 136, 84, 0.5)` | `rgba(0, 134, 83, 0.6)` | `rgba(0, 136, 84, 0.5)` |
| `--cc-radius` | `4px` | `8px` | `var(--cc-unit-0-5x)` | `var(--cc-radius-sm)` |

Rows where "Before" and "Now" match only point at a different token; the value you see is unchanged.

## Removed (0)

None. Every name in the baseline is still emitted, so the tokens release check passes. `Surface/surface-black` no longer exists in the new Figma file, but it was never in our exports, so nothing local was removed (`cc-tooltip` only references it with a `palette-black` fallback).

## Added tokens (42)

| CSS name | Dark (default) | Light |
|---|---|---|
| `--cc-shadow-default` | `rgba(26, 32, 44, 0.4)` | `rgba(87, 101, 131, 0.2)` |
| `--cc-palette-transparent` | `rgba(0, 0, 0, 0)` | `rgba(0, 0, 0, 0)` |
| `--cc-palette-gray-150` | `#e9eef5` | `#e9eef5` |
| `--cc-palette-gray-250` | `#d8dfe8` | `#d8dfe8` |
| `--cc-palette-gray-350` | `#b2bfcf` | `#b2bfcf` |
| `--cc-palette-gray-650` | `#384354` | `#384354` |
| `--cc-palette-gray-850` | `#181c26` | `#181c26` |
| `--cc-palette-gray-50-opacity-50` | `rgba(247, 250, 252, 0.5)` | `rgba(247, 250, 252, 0.5)` |
| `--cc-palette-gray-100-opacity-50` | `rgba(237, 242, 247, 0.5)` | `rgba(237, 242, 247, 0.5)` |
| `--cc-palette-gray-150-opacity-50` | `rgba(233, 238, 245, 0.5)` | `rgba(233, 238, 245, 0.5)` |
| `--cc-palette-gray-200-opacity-50` | `rgba(226, 232, 240, 0.5)` | `rgba(226, 232, 240, 0.5)` |
| `--cc-palette-gray-250-opacity-50` | `rgba(216, 223, 232, 0.5)` | `rgba(216, 223, 232, 0.5)` |
| `--cc-palette-gray-300-opacity-50` | `rgba(203, 213, 224, 0.5)` | `rgba(203, 213, 224, 0.5)` |
| `--cc-palette-gray-350-opacity-50` | `rgba(178, 191, 207, 0.5)` | `rgba(178, 191, 207, 0.5)` |
| `--cc-palette-gray-400-opacity-50` | `rgba(160, 174, 192, 0.5)` | `rgba(160, 174, 192, 0.5)` |
| `--cc-palette-gray-650-opacity-50` | `rgba(56, 67, 84, 0.5)` | `rgba(56, 67, 84, 0.5)` |
| `--cc-palette-yellow-250` | `#e5dd83` | `#e5dd83` |
| `--cc-palette-teal-opacity` | `rgba(44, 122, 123, 0.6)` | `rgba(44, 122, 123, 0.6)` |
| `--cc-palette-cyan-opacity` | `rgba(14, 141, 167, 0.6)` | `rgba(14, 141, 167, 0.6)` |
| `--cc-font-family` | `'Kumbh Sans', sans-serif` | `'Kumbh Sans', sans-serif` |
| `--cc-surface-surface-floating` | `#ffffff` | `#171923` |
| `--cc-text-constant-white` | `#ffffff` | `#ffffff` |
| `--cc-text-constant-black` | `#000000` | `#171923` |
| `--cc-text-inverse` | `#000000` | `#ffffff` |
| `--cc-text-inverse-low-emphasis` | `#4a5568` | `#a0aec0` |
| `--cc-border-subtle` | `rgba(0, 0, 0, 0)` | `#d8dfe8` |
| `--cc-alert-error-lowest-contrast` | `#571418` | `#fbdede` |
| `--cc-alert-warning-lowest-contrast` | `#5c2717` | `#f7e5c6` |
| `--cc-alert-info-lowest-contrast` | `#1f406d` | `#cae8fa` |
| `--cc-alert-success-lowest-contrast` | `#004d30` | `#b5f3d3` |
| `--cc-radius-sm` | `8px` | `8px` |
| `--cc-radius-lg` | `8px` | `8px` |
| `--cc-badge-badge-radius` | `2px` | `2px` |
| `--cc-brand-lightest` | `#b5f3d3` | `#b5f3d3` |
| `--cc-brand-light` | `#25c986` | `#25c986` |
| `--cc-brand-main` | `#008854` | `#008854` |
| `--cc-brand-dark` | `#005c39` | `#005c39` |
| `--cc-brand-darkest` | `#004d30` | `#004d30` |
| `--cc-brand-transparent` | `rgba(0, 136, 84, 0.5)` | `rgba(0, 136, 84, 0.5)` |
| `--cc-surface-control-input` | `#242c3a` | `#f7fafc` |
| `--cc-accent-highest-contrast` | `#b5f3d3` | `#004d30` |
| `--cc-accent-high-contrast` | `#25c986` | `#005c39` |

## Modes

Each mode overrides only its own collection, on `<html>`. Without an attribute the first value applies.

| Attribute | Values |
|---|---|
| `data-cc-theme` | dark (default), light |
| `data-cc-brand` | green (default), blue, gray, red, teal |
| `data-cc-radius` | soft (default), sharp, round |
| `data-cc-font` | kumbh-sans (default), geist, ibm-plex-sans, inter, manrope, outfit, quicksand |
| none (Typography collection) | desktop (built into `:root`); mobile is exported to `src/typography-mobile.tokens.json` but not built, as before this update |

The Typography collection still has its Desktop and Mobile modes in the new file; neither was dropped. Mobile has no attribute yet because it was never built. The "Tereza's glupost" Color Tokens mode is skipped in the export: it duplicates Light and should be deleted in Figma.

### Brand colours per `data-cc-brand`

| Token | green | blue | gray | red | teal |
|---|---|---|---|---|---|
| `--cc-brand-lightest` | `#b5f3d3` | `#cae8fa` | `#edf2f7` | `#fbdede` | `#b2f5ea` |
| `--cc-brand-light` | `#25c986` | `#6fbcf3` | `#cbd5e0` | `#f59090` | `#4fd1c5` |
| `--cc-brand-main` | `#008854` | `#378ad8` | `#718096` | `#ef6c6c` | `#319795` |
| `--cc-brand-dark` | `#005c39` | `#2f74bc` | `#4a5568` | `#ca3535` | `#2c7a7b` |
| `--cc-brand-darkest` | `#004d30` | `#2a4b78` | `#242c3a` | `#9b2c2c` | `#234e52` |
| `--cc-brand-transparent` | `rgba(0, 136, 84, 0.5)` | `rgba(47, 116, 188, 0.6)` | `rgba(74, 85, 104, 0.5)` | `rgba(202, 53, 53, 0.6)` | `rgba(44, 122, 123, 0.6)` |

The accent colours point at these: `accent-main` → `brand-main`, `accent-highest-contrast` → `brand-lightest` in Dark and `brand-darkest` in Light, and so on.

### Radius per `data-cc-radius`

| Token | soft | sharp | round |
|---|---|---|---|
| `--cc-radius` | `8px` | `0px` | `999px` |
| `--cc-radius-sm` | `8px` | `0px` | `999px` |
| `--cc-radius-lg` | `8px` | `0px` | `20px` |
| `--cc-badge-badge-radius` | `2px` | `0px` | `2px` |

## Designer questions

1. **`text-constant-black`** is `Palette/black` in Dark but `Palette/gray/900` in Light, while `text-constant-white` is pure white in both. Intended? Unused in code today.
2. **`palette-green-opacity`** changed in the file from #008653 at 0.6 to #008854 at 0.5. The lower alpha lightens the hover of every outlined and text button. Intended?

Settled, not questions: `radius-sm` and `radius-lg` differ only in Round (999px and 20px) and only Dialog binds `radius-lg`; `surface-floating` is the intended inverse tooltip surface.

## Triage notes for Step 3

Recorded for the component owners: the Step 2 bucket and the change each component makes in Step 3.

- **`cc-tooltip` (Style tweak, Step 3):** background `palette-black` → `surface-surface-floating`, text `text-high-emphasis` → `text-inverse`, to match the inverse tooltip in the new file (white in Dark, near-black in Light). Kept here as a triage note; it is not a designer question.
- **`accent-light` users (Step 3):** remap by role, as in the table under Renamed tokens.
