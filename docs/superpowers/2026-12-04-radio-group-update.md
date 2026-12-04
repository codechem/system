# Radio group update (`<cc-radio-group>`, `<cc-radio>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for the radio group, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align `cc-radio` with the Radio button set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `370:1622`, 10 variants) without changing its API. `cc-radio-group` has no styles of its own and doesn't change. Part of the `accent-light` remap group.

## What changed in Figma

Compared with the old file (same set id) by variable ID:

| Variant | Old | New |
|---|---|---|
| Selected, Enabled and Focused | `Accent/light` [209:13759] | `Accent/high contrast` [198:13654] |
| Selected, Hovered and Pressed | `Accent/main` [198:13654] | `Accent/Main` [5019:18419] |
| Unselected, Enabled and Focused | `Border/medium-contrast` | unchanged |
| Unselected, Hovered and Pressed | `Border/low-contrast` | unchanged |
| Disabled, selected and unselected | `Border/medium-contrast` at 40 % opacity | unchanged |
| Focus ring, Pressed opacity (70 %), 40 px box, 24 px icon | | unchanged |

**Hovered and Pressed:** Figma renamed variable 198:13654 from `Accent/main` to `Accent/high contrast` and added a new `Accent/Main`, which the hover binds. By name the hover is unchanged, and `--cc-accent-main` keeps its colour (#008854), so the code stays.

## What changed in code

`packages/components/src/radio/cc-radio.ts`, styles only:

- Checked: `--cc-accent-light` → `--cc-accent-high-contrast`.
- `font-family` moves to `--cc-typeface-font-family`, from the deprecated alias.

Everything else stays as bound:
- Hover and pressed `--cc-accent-main`.
- Unchecked `medium-contrast` / `low-contrast`.
- Disabled `medium-contrast` at 40 % opacity, selected disabled included.
- Focus adds only the ring.

No change to attributes, events, keyboard behaviour, form behaviour or stories.

`cc-radio.test.ts`: the colour test checks `--cc-accent-high-contrast`, plus a new test with 2 cases (26 tests in total). On keyboard focus, a selected radio stays `accent-high-contrast` and an unselected one stays `border-medium-contrast`. The second case guards against copying the checkbox's new focus colour before the designer rebinds the radio.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 607 component tests (26 in `cc-radio.test.ts`), `build-storybook` and the Storybook docs tests (12/12).
- Mutations, each caught by at least one test:
  - checked back to `accent-light`
  - focus recolouring the box like hover
- **Against the baseline `radio.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 0.02 % of pixels differ (`radio.focus.png` 0.02 %), for exactly one reason:
  1. **Selected, enabled radio:** #4ad99b → `accent-high-contrast` #25c986.

  Nothing else differs. The unselected radios, both disabled radios and the focus ring are pixel-identical.
- In Chrome:
  - Tab focuses the selected radio with the ring, in the new green.
  - Hover darkens it to `accent-main`.
  - The disabled option is dimmed as before.
  - Light: the selected radio is the dark accent, and the labels are dark.

## Awaiting designer

The radio doesn't follow the pattern the designer set for the checkbox during this step ([checkbox update](2026-12-04-checkbox-update.md)). These go to the designer in one batch with the open button and checkbox items. They are not code decisions: the code follows the radio as bound today.

- If the designer rebinds the radio before this PR is merged, the diff is re-run on this branch.
- Otherwise the rebind is a later Style tweak PR.

| | Checkbox (updated) | Radio button (bound today) |
|---|---|---|
| Disabled | colours at 100 %: `Border/lowest-contrast`, `Accent/lowest contrast`; label `Text/disabled` | 40 % opacity; the selected one turns gray (`Border/medium-contrast`) |
| Focused, unselected | `Border/low-contrast` | `Border/medium-contrast` |
| Selected, hovered and pressed | `Accent/low contrast` | `Accent/Main` |

1. **Disabled:** should the radio use colours instead of opacity, like the checkbox, with the selected one staying green (`Accent/lowest contrast`) and the label in `Text/disabled`?
2. **Focused, unselected:** should it be `Border/low-contrast`, like the checkbox?
3. **Selected hover and pressed:** `Accent/low contrast` like the checkbox, or `Accent/Main`?
