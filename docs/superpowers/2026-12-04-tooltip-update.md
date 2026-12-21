# Tooltip update (`<cc-tooltip>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-tooltip`, bucket **Structural** ([triage](2026-12-03-component-triage.md)). Align the tooltip with the Tooltip set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `513:590`, Direction Top / Bottom / Left / Right). The update adds Figma's optional supporting text. It is the last of the three components (with Alert and Button) that make the Light theme readable.

## What changed in Figma

| Part | Old | New |
|---|---|---|
| Bubble background | `Surface/surface-black` (a non-local variable) | `Surface/surface-floating` → `--cc-surface-surface-floating` |
| Label colour | `Text/high emphasis` | `Text/inverse` → `--cc-text-inverse` |
| Supporting text | none | optional ("Show supporting text", off by default), under the label: `Text/inverse-low-emphasis`, Label/small (12/16), regular |
| Layout | one row, fixed 28 px high | vertical auto layout, 2 px gap, height fits the content |
| Padding | 4 px / 8 px | unchanged (left and right bound to `padding - 1`, top and bottom unbound) |
| Radius | `radius` | unchanged |
| Label text style | Label/medium | unchanged |
| Arrow | 16 × 8 px polygon, about 6 px visible | unchanged |

**The inverted look is intended.** `surface-floating` is white in Dark and gray-900 in Light. So the default (Dark) tooltip changes from a black bubble with white text to a white bubble with black text, and Light gets a dark bubble. The old file bound a non-local `Surface/surface-black`, and `surface-floating` replaces it. This was confirmed with the designer.

## What changed in code

`packages/components/src/tooltip/cc-tooltip.ts`:

- **New `supporting-text` attribute** (`supportingText` property, default `''`). It matches the attribute of the same name on `cc-list-item` and `cc-textarea`. The line is drawn under the label only when the value isn't empty, which stands in for Figma's boolean. The default slot is still the label, so existing markup works unchanged.
- **Bubble:**
  - Background `--cc-surface-surface-floating`, which replaces `--cc-surface-surface-black` (a token that never existed) and its `--cc-palette-black` fallback.
  - Label `--cc-text-inverse`.
  - `font-family: var(--cc-typeface-font-family)`, which replaces the deprecated alias.
  - A flex column with `gap: var(--cc-gap-gap-0-25)` (2 px; `--cc-gap-gap-0-5` is 4 px).
- **Supporting text:** `--cc-text-inverse-low-emphasis`, `--cc-text-size-label-s` / `--cc-line-height-label-s`.
- **No wrapping:** the supporting text stays on one line, like the label (`white-space: nowrap` on the bubble). Long text makes the tooltip wider. Wrapping would need a max width, and Figma has none.
- **Accessible description:** the inner trigger still points at the `cc-tooltip` host through `ariaDescribedByElements`. Chrome builds the description from the host's rendered content, so it includes the supporting text: "Save the draft Last saved 2 minutes ago".

  The suggested alternative, an `aria-describedby` id that points at an element in the same shadow root, isn't possible. Id references resolve only inside one DOM tree, and the trigger's inner `<button>` is never in the tooltip's tree. A native button is in the page, a `cc-button`'s button is in that button's shadow root, and the text is in the tooltip's shadow root. Element reflection is the one reference that crosses from a shadow root out to the host.

`apps/storybook/src/docs/component-guides.ts`: one usage line for `supporting-text` (keep both lines short, because they don't wrap), and the markup example now uses it.

`cc-tooltip.stories.ts`:
- A `supportingText` control.
- A "With supporting text" story.
- All variants keeps the four original tooltips in their old grid cells, so baselines still line up, and adds the four supporting-text variants in two new rows below.

`cc-tooltip.test.ts`: the colour test uses the new tokens, plus 7 new tests (28 in total):

- In Light: the bubble is dark, the label is white, and the supporting text uses its own Light value.
- No supporting text by default.
- Supporting text:
  - its colour, 12/16 size and no wrapping
  - the 2 px gap under the label, left-aligned with it
  - a 46 px bubble
- For a native button and for a `cc-button` trigger: the description includes the supporting text and follows changes and removal.
- Changing and removing the attribute updates the line.

**How the description is tested:** with Chrome's own accessibility tree (CDP `Accessibility.getFullAXTree`), as the existing description tests already do. A throwaway probe showed that `page.getByRole(..., { description })` can't be used here. Vitest's locator ignores the `description` option, so a wrong description matched as well. `toHaveAccessibleDescription` can't be used either: it computes the description in JavaScript (dom-accessibility-api), which doesn't follow element reflection or shadow DOM, so it saw no description at all.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 611 component tests (28 for `cc-tooltip`), `build-storybook` and the Storybook docs tests (12/12). The regenerated manifest lists `supporting-text`.
- Mutations, each caught by at least one test:
  - background back to `palette-black`
  - label back to `high-emphasis`
  - background fixed to white (caught by the Light test)
  - supporting text on `text-low-emphasis`
  - gap 0
  - gap 4 px
  - supporting text wrapping
  - supporting line always drawn
  - supporting text at Label/medium size
  - supporting text fixed to its Dark value (caught by the Light test)
- **Against the baseline `tooltip.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 6.35 % of pixels differ (`tooltip.focus.png` 6.37 %), for exactly these reasons:
  1. **All four tooltips:** black bubble with white text → white bubble with black text, including the arrows. Sizes and positions are unchanged.
  2. **Trigger buttons (`cc-button`):** corners 4 px → 8 px, from the tokens sync (`--cc-radius`), not from this branch.
  3. **Two new rows** in All variants: the four supporting-text tooltips, which have no baseline.

  Nothing else differs.
- In Chrome:
  - Hover opens the tooltip: a white bubble with black text and gray supporting text.
  - Tab focus opens it, and the trigger shows its focus ring.
  - The Light theme gives a dark bubble with white text and light gray supporting text.
  - Escape closes it.

## Designer questions

Both closed with the recommendation; the code already matched it.

1. **Label font binding. Closed.** The label binds `font-family` (Typography Style), while the supporting text binds `Typeface/font-family`. Both resolve to the same family in every font mode (decision 8). Both use `--cc-typeface-font-family` in code; Figma may align the label binding.
2. **Vertical padding. Closed.** The top and bottom padding (4 px) are unbound, while left and right bind `padding - 1`. Top and bottom bind `padding - 0,5` (`--cc-padding-padding-0-5` in code); Figma may add the binding.

## Review

A `general-purpose` reviewer worked read-only, with a scratch copy and throwaway browser probes. It was given this write-up as the spec, the skill's section 2 conventions and the plan's Definition of Done.

**Verdict: ready to merge.** No Critical or Important findings.

**What the reviewer confirmed by running code:**
- The description includes the supporting text and updates live, for a native button and for a `cc-button`, including supporting text added later.
- Contrast:
  - Dark: label 21:1, supporting text 7.53:1.
  - Light: label 17.5:1, supporting text 7.76:1.
- In all four placements, LTR and RTL:
  - the bubble with supporting text is 46 px high
  - the supporting text sits 2 px below the label, aligned with it
  - the left and right arrows stay centred
- The stories keep the original baseline cells.

| Severity | Finding | Fix or reason left |
|---|---|---|
| Minor | The description test covered only `cc-button`, and not changes to the supporting text | Fixed: the test now runs for a native button and a `cc-button`, and checks the description after a change and after removal |
| Minor | The Light test didn't check the supporting-text colour | Fixed: the Light test asserts `--cc-text-inverse-low-emphasis` and that it differs from `--cc-text-low-emphasis`. Mutation: a hard-coded Dark value fails only this test |
| Minor | The Storybook usage guide didn't mention `supporting-text` | Fixed in `component-guides.ts` |
| Minor | The `create-cc-component` skill still tells new components to use `--cc-typeface-typeface` | Left: outside this component. The skill should switch to `--cc-typeface-font-family` in a separate change |
| Minor | The label wrapper had no class, and the test found it through `slot.parentElement` | Fixed: `class="label"`, and the test uses it |

**Set aside by the reviewer** (agreed):
- Long text in left/right placements can overlap the trigger when space runs out. This is the same as long labels before, and the result of keeping no-wrap.
- `supporting-text=" "` draws an empty line, the same truthiness check as `cc-list-item` and `cc-textarea`.
- `supporting-text` doesn't reflect, like its siblings, and it doesn't drive styling.
- The description reads as one run without punctuation, which is how Chrome builds it from content.
- `surface-floating` and `inverse-low-emphasis` need the tokens release first, as the release order already requires.

**After the fixes:** `tsc` and `npm run build` pass, and so do 611 component tests (28 for `cc-tooltip`), `build-storybook` and the docs tests (12/12).
