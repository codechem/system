# Radio group update (`<cc-radio-group>`, `<cc-radio>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for the radio group, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align `cc-radio` with the Radio button set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `370:1622`, 10 variants) without changing its API. `cc-radio-group` has no styles of its own and doesn't change. Part of the `accent-light` remap group.

## What changed in Figma

Compared with the old file (same set id) by variable ID. While this PR was open, the designer rebound the Disabled and Focused-unselected variants (the checkbox-parity items), and the branch was re-run against them. The table shows the final state.

| Variant | Old | New |
|---|---|---|
| Selected, Enabled and Focused | `Accent/light` [209:13759] | `Accent/high contrast` [198:13654] |
| Selected, Hovered and Pressed | `Accent/main` [198:13654] | `Accent/Main` [5019:18419] |
| Unselected, Enabled | `Border/medium-contrast` | unchanged |
| **Unselected, Focused** | `Border/medium-contrast` | `Border/low-contrast` |
| Unselected, Hovered and Pressed | `Border/low-contrast` | unchanged |
| **Disabled, selected and unselected** | `Border/medium-contrast` at 40 % opacity | `Border/lowest-contrast` at 100 % |
| Focus ring, Pressed opacity (70 %), 40 px box, 24 px icon | | unchanged |

**Hovered and Pressed:** Figma renamed variable 198:13654 from `Accent/main` to `Accent/high contrast` and added a new `Accent/Main`, which the hover binds. By name the hover is unchanged, and `--cc-accent-main` keeps its colour (#008854), so the code stays.

## What changed in code

`packages/components/src/radio/cc-radio.ts`, styles only:

- Checked: `--cc-accent-light` → `--cc-accent-high-contrast`.
- Keyboard focus on an unchecked radio turns the icon `--cc-border-low-contrast`, the same as hover. A checked radio keeps `--cc-accent-high-contrast` on focus.
- **Disabled** no longer uses `opacity: 0.4`:
  - the icon is `--cc-border-lowest-contrast`, checked or not, and hover doesn't change it
  - the label is `--cc-text-disabled`, as agreed for the checkbox, since the set has no label
  - the cursor stays `not-allowed`
- `font-family` moves to `--cc-typeface-font-family`, from the deprecated alias.

Hover and pressed stay as bound: `--cc-accent-main` when checked, `--cc-border-low-contrast` when not.

No change to attributes, events, keyboard behaviour, form behaviour or stories.

`cc-radio.test.ts`: 27 tests.

- The colour test checks `--cc-accent-high-contrast`.
- The old "turns grey when disabled and selected" test asserted `medium-contrast` at 40 % opacity. It is replaced by a test with 2 cases, because the design changed on purpose: checked and unchecked disabled radios use `border-lowest-contrast` at opacity 1 with a `text-disabled` label, and hover doesn't change the icon.
- Keyboard focus: a selected radio stays `accent-high-contrast`, and an unselected one turns `border-low-contrast`. The first version of this branch asserted `medium-contrast` here; it was updated to the rebinding.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 608 component tests (27 in `cc-radio.test.ts`), `build-storybook` and the Storybook docs tests (12/12).
- Mutations, each caught by at least one test:
  - checked back to `accent-light`
  - the 40 % disabled opacity back
  - disabled icon on `medium-contrast`
  - disabled hover not blocked
  - selected disabled icon in green (`accent-lowest-contrast`), as on the checkbox
  - no focus colour on an unselected radio
  - the focus colour also on a selected radio
- **Against the baseline `radio.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 0.05 % of pixels differ (`radio.focus.png` 0.05 %), for exactly these reasons:
  1. **Selected, enabled radio:** #4ad99b → `accent-high-contrast` #25c986.
  2. **Selected, disabled radio:** `medium-contrast` at 40 % → `lowest-contrast` (gray-700) at 100 %.
  3. **Unselected, disabled radio:** the same change.

  Nothing else differs. The unselected enabled radio and the focus ring are pixel-identical. All variants has no label text, and its first Tab lands on the selected radio, so the disabled labels and the unselected focus colour are covered by the tests and the Chrome check.
- In Chrome:
  - Dark: Tab on an unselected radio shows the ring and the darker `low-contrast` icon. Disabled radios are gray `lowest-contrast` with gray `text-disabled` labels.
  - Light: the same, with pale disabled icons.

## Awaiting designer

The rebinding resolved two of the three checkbox-parity items. One difference from checkbox and tabs remains.

| Item | Status |
|---|---|
| Disabled: colours instead of 40 % opacity | **Resolved**, coded |
| Focused, unselected: `Border/low-contrast` | **Resolved**, coded |
| Selected, hovered and pressed: `Accent/Main`, while the checkbox uses `Accent/low contrast` | **Unchanged** in the rebinding. Coded as bound (`Accent/Main`); confirm with the designer that this difference is intended |
| **Selected, disabled:** gray `Border/lowest-contrast`, while the checkbox and tabs use green `Accent/lowest contrast` | **Open:** gray on purpose, or should it be green like the others? Coded as bound (gray) |
