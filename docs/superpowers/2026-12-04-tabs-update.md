# Tabs update (`<cc-tab>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-tab`, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align the tab with the Tab set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `337:2993`, 20 variants: Enclosed/Line × Selected × 5 states) without changing its API. Part of the `accent-light` remap group.

## What changed in Figma

Compared with the old file (same set id) by variable ID. During this step the designer also rebound the Disabled variants to colours instead of opacity, as for the checkbox. The table shows the final state.

| Part | Old | New |
|---|---|---|
| Selected label, both types (Enabled, Hovered, Pressed, Focused) | `Accent/light` | `Accent/high contrast` |
| Selected Line underline, 3 px | `Accent/light` | `Accent/high contrast` |
| **Disabled, unselected** (both types): label / 2 px underline | `Text/low-emphasis` / `Border/low-contrast`, variant at 40 % opacity | `Text/disabled` / `Border/lowest-contrast` at 100 % |
| **Disabled, selected Line**: label and underline | `Accent/light` at 40 % | `Accent/lowest contrast` at 100 % |
| **Disabled, selected Enclosed**: label / top, left and right edges | `Accent/light` / `Border/low-contrast` at 40 % | `Accent/lowest contrast` / `Border/lowest-contrast` at 100 % |
| Unselected label and underline, selected Enclosed edges, hover and pressed `surface-2`, Pressed 70 %, focus ring, padding, Body/md medium | | unchanged |
| Top corners | `radius` (4 px) | `radius`, unchanged binding; now 8 px from the tokens sync |

## What changed in code

`packages/components/src/tab/cc-tab.ts`, styles only:

- Selected: label and Line underline `--cc-accent-light` → `--cc-accent-high-contrast`.
- **Disabled** no longer sets `opacity: 0.4`. It uses colours, as bound:
  - Unselected: label `--cc-text-disabled`, underline `--cc-border-lowest-contrast`.
  - Selected: label `--cc-accent-lowest-contrast`; the Line underline is `--cc-accent-lowest-contrast` and the Enclosed edges are `--cc-border-lowest-contrast`.
  - Hover and pressed still don't apply, and the cursor stays `not-allowed`.
- `font-family` moves to `--cc-typeface-font-family`, from the deprecated alias.

No change to attributes, events, keyboard behaviour or stories.

`cc-tab.test.ts`: 30 tests (was 23).

- The two `accent-light` assertions check `--cc-accent-high-contrast`.
- The "disables the inner button" test now expects opacity 1. It checked the old 40 % opacity, which the design replaced on purpose.
- New tests:
  - the selected label keeps `high-contrast` on hover (Enclosed and Line)
  - disabled colours for unselected Enclosed and Line, selected Line and selected Enclosed
  - a re-enabled tab returns to its enabled colours

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 612 component tests (30 for `cc-tab`), `build-storybook` and the Storybook docs tests (12/12).
- Mutations, each caught by at least one test:
  - selected label back to `accent-light`
  - Line underline back to `accent-light`
  - the 40 % disabled opacity back
  - disabled label on `low-emphasis`
  - disabled underline and edges on `low-contrast`
  - disabled selected label on `high-contrast`
  - no disabled rule for the Line underline
- **Against the baseline `tab.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 0.19 % of pixels differ (`tab.focus.png` 0.20 %), for exactly these reasons:
  1. **Selected labels (Enclosed and Line) and the selected Line underline, enabled:** #4ad99b → `accent-high-contrast` #25c986.
  2. **Disabled, selected:** label and Line underline from `accent-light` at 40 % to `accent-lowest-contrast` (green-900), which is darker.
  3. **Disabled, unselected:** the label goes from `low-emphasis` at 40 % to `text-disabled` (gray-500). The underline goes from `low-contrast` at 40 % to `lowest-contrast`, below the diff threshold.
  4. **Enclosed selected corners:** 4 px → 8 px, from the tokens sync (`--cc-radius`), not from this branch.

  Nothing else differs. The enabled unselected tabs and the focus ring are unchanged.
- In Chrome:
  - Dark:
    - hovering a selected Line tab fills `surface-2` and keeps the green label and underline
    - Tab shows the focus ring
    - disabled selected tabs are dark green, and disabled unselected tabs are gray
  - Light: the selected tabs are dark green, and the disabled selected tabs are pale green.

## Awaiting designer

- **Selected disabled tabs have low contrast by design.** They are green-900 on the Dark background and green-100 on the Light one. This is as bound and the same approach as the checkbox. Disabled controls are exempt from WCAG contrast, so it's a note, not a question.
- **The radio doesn't match yet.** A selected disabled tab or checkbox uses `Accent/lowest contrast`, but the rebound radio uses gray `Border/lowest-contrast`. This is tracked in the [radio group update](2026-12-04-radio-group-update.md).
