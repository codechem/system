# Button update (`<cc-button>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-button`, including the icon-only button, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align the button with the Button and Icon Button sets in the new Figma file (`v85quD774pp0PKYMRdMVb7`) without changing its API. With Alert and Tooltip, this makes the Light theme readable.

## What changed in Figma

Compared with the old file by variable ID. The Medium variants of both sets, for every style, color and state:

| Part | Old | New |
|---|---|---|
| Filled Primary / Destructive label and icon | `Text/high emphasis` | `Text/constant white` |
| Outlined / Text Primary label, icon and stroke | `Accent/light` | `Accent/high contrast` |
| Outlined / Text Destructive label, icon and stroke | `Alert/error/light` | `Alert/error/high contrast` (same variable, renamed) |
| Filled Primary / Destructive hover | `Accent/dark`, `Alert/error/dark` | `low contrast` (same variables, renamed) |
| Outlined / Text Primary hover tint | `Palette/green opacity` at 60 % | at 50 % (the token value changed in the tokens sync) |
| Filled Secondary hover | `surface-2` | `surface-1` |
| Filled Secondary pressed | opacity only | `surface-2` background |
| Text Secondary hover, Button and Icon Button | transparent tint | `surface-1` |
| Outlined Secondary hover, Icon Button | transparent tint | `surface-1` |
| Outlined Secondary hover, Button | transparent tint | unchanged, coded as `surface-1` (see Figma fixes for the designer) |
| Accent icon-only icon | `Accent/light` | `Accent/high contrast` |
| Filled Secondary background | `surface-highlight` (stale id `182:12370`) | `surface-highlight` (`5125:21162`), same token |
| Filled states, all colors | no stroke | 1 px `Border/subtle` at 0 % opacity, not coded (decision 2) |
| Radius, padding, gaps, sizes, typography | | unchanged |

**Small and Large against the Medium pattern** (all 600 variants checked):

| Set | Variant | Medium pattern | Bound |
|---|---|---|---|
| Icon Button | Small, Filled Secondary, Hovered (Square and Round) | `surface-1` | `surface-2` |

No other deviations.

## What changed in code

`packages/components/src/button/cc-button.ts`, styles only:

- Filled label and icon: `--cc-text-constant-white` for Primary and Destructive. Secondary sets `--cc-text-high-emphasis` explicitly.
- Tone and stroke (Outlined/Text label, icon and stroke, and the Accent icon): `--cc-accent-light` → `--cc-accent-high-contrast`; Destructive `--cc-alert-error-light` → `--cc-alert-error-high-contrast`.
- Filled hover: `--cc-accent-dark` / `--cc-alert-error-dark` → `-low-contrast` (same values, no deprecated names left).
- Primary hover tint: 60 % → 50 % of `--cc-accent-transparent`. Destructive keeps 60 %.
- Secondary: hover `--cc-surface-surface-1` for Filled, Outlined and Text, Button and icon-only alike. Filled pressed is `--cc-surface-surface-2`. Outlined and Text pressed keep the transparent tint. New private variables `--_bg-pressed` and `--_tint-hover` carry this.
- `font-family`: `--cc-typeface-typeface` → `--cc-typeface-font-family` (the deprecated alias). Tests and build pass with the switch.

No change to attributes, defaults, slots, parts, events or stories.

`apps/storybook/src/docs/StylingAndTheming.mdx`: the accent override example sets the contrast tokens that the button now reads (`high-contrast`, `low-contrast`, and the rest of the family), at 50 % transparency. It keeps overriding `--cc-accent-light`, `--cc-accent-dark` and `--cc-accent-shade`, because Checkbox, Chip, Switch and others still read them until their Step 3 PRs. A note explains why the new and the deprecated names must be overridden together.

`cc-button.test.ts`: the tone test uses the new tokens, and a new "colours, as bound in the new Figma file" block adds the tests below. 40 tests in total.

- Filled label per color.
- In Light: Primary and Destructive labels are white; Secondary is `high-emphasis` and not white.
- Outlined/Text Primary label and stroke.
- Hover tints at 50 % and 60 %.
- Filled hover and pressed.
- Secondary Text/Outlined hover and pressed, including icon-only.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 611 component tests, `build-storybook` and the Storybook docs tests (12/12).
- Mutations, each caught by at least one test:
  - Filled label back to `high-emphasis`.
  - Tone back to `accent-light`.
  - Tint back to 60 %.
  - Secondary hover back to `surface-2`.
  - No Secondary pressed background.
  - Secondary Text/Outlined hover keeping the tint.
  - Secondary Filled label white. This one needs the Light test, because both tokens are white in Dark.
- **Against the baseline `button.png`** (Dark, regenerated from `figma-baseline-2026-12-02`), 0.81 % of pixels differ, from exactly two causes:
  1. **Primary Outlined and Text, all sizes and states:** label, icon and outline go from `accent-light` #4ad99b to `accent-high-contrast` #25c986.
  2. **Corners on all Filled and Outlined buttons:** 4 px → 8 px. This comes from the tokens sync (`--cc-radius` is now 8 px), not from this branch.

  Nothing else differs. Filled Primary and Destructive labels are white in Dark both before and after. Secondary, Destructive and disabled opacity are pixel-identical. `button.focus.png` differs by the same causes (0.83 %), so the focus ring is unchanged. Hover and pressed don't show in static screenshots, so tests and the Chrome check cover them.
- In Chrome:
  - Light: Filled Primary and Destructive show white labels, and Secondary shows dark labels on the light surface.
  - Dark: Outlined Secondary hover fills with `surface-1`; Text Primary hover shows the 50 % green tint.
  - Tab shows the green focus ring.

## Figma fixes for the designer

All three were confirmed with the designer. The code stays as it is, and the Figma file should be updated to match it.

1. **Outlined Secondary hover, Button set:** rebind it from the transparent tint to `surface-1`, as the Icon Button set and every other Secondary hover already are. Code: `surface-1` in both sets.
2. **Icon Button Small, Filled Secondary, Hovered** (Square and Round): rebind it from `surface-2` to `surface-1`, like every other size and the Button set. Code: `surface-1` for all sizes.
3. **Invisible stroke:** remove the 1 px `Border/subtle` stroke at 0 % opacity from the Filled states. It isn't coded (decision 2), and nothing changes in code.
