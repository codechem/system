# Checkbox update (`<cc-checkbox>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-checkbox`, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align the checkbox with the Checkbox set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `373:15965`, 20 variants) without changing its API. This is the first of the `accent-light` remap group.

## What changed in Figma

Compared with the old file (same set id) by variable ID. The designer updated the set twice during this step: once to fix the Focused opacity, and once to give both Disabled variants a colour instead of opacity. The table shows the final state.

| Variant | Old | New |
|---|---|---|
| Selected, Enabled and Focused | `Accent/light` [209:13759] | `Accent/high contrast` [198:13654], a different variable |
| Selected, Hovered and Pressed | `Accent/dark` | `Accent/low contrast`, same variable renamed |
| **Selected, Disabled** | `Accent/light` at 40 % opacity | `Accent/lowest contrast` at 100 % |
| Unselected, Enabled | `Border/medium-contrast` | unchanged |
| Unselected, Hovered and Pressed | `Border/low-contrast` | unchanged |
| **Unselected, Focused** | `Border/medium-contrast`, box at 70 % opacity | `Border/low-contrast` at 100 % |
| **Unselected, Disabled** | `Border/medium-contrast` at 40 % opacity | `Border/lowest-contrast` at 100 % |
| Focus ring, Pressed opacity (70 %), icon sizes (`icon-sm` / `icon-md`), 32 / 40 px boxes | | unchanged |

**Disabled no longer uses opacity.** Both Disabled variants use colour tokens at full opacity.

## What changed in code

`packages/components/src/checkbox/cc-checkbox.ts`, styles only:

- **Checked:** `--cc-accent-light` → `--cc-accent-high-contrast`. Checked hover and pressed: `--cc-accent-dark` → `--cc-accent-low-contrast` (same value).
- **Unchecked keyboard focus:** the box turns `--cc-border-low-contrast`, the same as hover, next to the focus ring. A checked box keeps `--cc-accent-high-contrast` on focus.
- **Disabled:** the 40 % opacity on the whole label (box and text) is gone.
  - Unchecked box: `--cc-border-lowest-contrast`. Checked box: `--cc-accent-lowest-contrast`.
  - Label text: `--cc-text-disabled`.
  - Hover and pressed don't change a disabled checkbox, and the cursor stays `not-allowed`.
  - This applies to `disabled` and to a checkbox inside a disabled fieldset.
- **Font:** `font-family` moves to `--cc-typeface-font-family`, from the deprecated alias.

**The label text isn't in Figma.** The set contains only the box. The enabled label keeps Label/medium in `--cc-text-high-emphasis`, chosen when the component was built ([2026-11-09-checkbox.md](2026-11-09-checkbox.md)). For the disabled label, the design team chose `Text/disabled` (`--cc-text-disabled`, gray/500 in both themes) at full opacity, to match the colour-only Disabled boxes.

No change to attributes, defaults, slot, events, form behaviour or stories.

`cc-checkbox.test.ts`: the colour test checks `--cc-accent-high-contrast`, and a new "state colours" block adds 8 tests (28 in total):

- Hover, unchecked and checked.
- Keyboard focus: unchecked turns `low-contrast`; checked stays `high-contrast`.
- Disabled, unchecked and checked:
  - the box colour
  - the label at opacity 1 and in `--cc-text-disabled`
  - no change on hover
- Disabled colours inside a disabled fieldset.
- In Light, the enabled label is `high-emphasis`, not the disabled colour.

The existing disabled-fieldset test checked the old 40 % label opacity. It now checks the new disabled label and box colours, because the design changed this on purpose.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 612 component tests (28 for `cc-checkbox`), `build-storybook` and the Storybook docs tests (12/12).
- Mutations, each caught by at least one test:
  - checked back to `accent-light`
  - checked hover changed to another accent token
  - no unchecked focus colour
  - focus colour also on a checked box
  - disabled label back to 40 % opacity
  - disabled unchecked on `medium-contrast`
  - disabled checked on `high-contrast`
  - disabled hover not blocked
  - enabled label in the disabled colour
- **Against the baseline `checkbox.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 0.12 % of pixels differ (`checkbox.focus.png` 0.12 %). The All variants story has boxes only, no label text. The differences are exactly these:
  1. **Checked, enabled (Large and Medium):** #4ad99b → `accent-high-contrast` #25c986.
  2. **Checked, disabled:** `accent-light` at 40 % → `accent-lowest-contrast` (green-900) at 100 %. Darker.
  3. **Unchecked, disabled:** `medium-contrast` at 40 % → `lowest-contrast` (gray-700) at 100 %. Slightly darker.

  Nothing else differs. The unchecked enabled boxes and the focus ring are unchanged. The first Tab in the focus capture lands on a checked box, so the baseline doesn't show the new unchecked focus colour; the tests and the Chrome check cover it.
- In Chrome:
  - Dark:
    - Tab on an unchecked box shows the ring and the lighter `low-contrast` box.
    - Hover darkens a checked box to `low-contrast`.
    - A disabled checkbox doesn't react to hover.
    - Disabled labels are gray `text-disabled`, and the boxes are the dark lowest-contrast colours.
  - Light: the checked box is the dark accent, disabled boxes are pale, and disabled labels are gray.

## Figma fixes for the designer

1. **Checkbox label:** the set has no text layer, so the label styles are defined only in code. Add a label to the component (for example a "Show label" option): Label/medium in `Text/high emphasis`, and `Text/disabled` when disabled. The disabled label colour was agreed with the design team.
