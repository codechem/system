# Table header (`<cc-table-header>`)

## Goal

Build `<cc-table-header>` from the Figma "Table header" component set (file `v85quD774pp0PKYMRdMVb7`, node `6274:26907`, opened from link node `6274:26763`, which is the "Table Header" documentation frame on the "Table Header" page). It is a sortable column header: a label with an optional sort arrow, across four interaction states.

## Requirements

### From Figma

- Component set `Table header`, 12 variants: `Sort` (Default | Descending | Ascending) × `State` (Default | Hovered | Pressed | Disabled).
- Every variant is 180 × 40 px (fixed), horizontal auto layout, items start-aligned and vertically centred. Padding `Padding/padding - 1` (8 px) left and right, 0 top and bottom. Gap `Gap/gap - 1` (8 px). Corner radius `radius-lg` (8 px).
- Label: Kumbh Sans SemiBold, text style `Label/large, semiBold` (`Text Size/label/l` 16 px, `Line Height/label/l` 24 px, `Font Weight/semi-bold`, `Typeface/font-family`), fill `Text/high-emphasis`.
- Icon: `arrow_upward` (Ascending) or `arrow_downward` (Descending), width `icon-md` (24 px). For Sort=Default the icon layer is hidden.
- Hovered: fill `Surface/surface-highlight-transparent` (gray 600 at 50 %).
- Pressed: fill `Surface/surface-0`.
- Disabled: identical to Default (no opacity, no fill). Confirmed with the design team on 2026-12-02: Disabled means a **non-sortable header**, a plain label with no hover, pressed or focus states, and not greyed out.

### Expected behaviour

- The plan has no row or wave notes for a table header; the WAI-ARIA sortable table pattern applies: the column header cell carries `aria-sort`, and the sort control inside it is a native button named by the column label.
- Keyboard operable (Enter and Space), shared focus style, disabled blocks clicks and listeners.

## Steps taken

1. Read the set with the `figma-inspect.md` scripts (step A found the single set on the page, step B described its 12 variants with bound variable names) and took the Figma screenshot.
2. Checked tokens in `packages/tokens/dist/tokens.css`. All exist except `radius-lg`: the exported `corner-radius.tokens.json` only has `radius` (4 px) and `round`. The build uses `--cc-unit-1x` (8 px), the same fallback `<cc-calendar>` uses for its 8 px corners. Token files were not changed.
3. Wrote `packages/components/src/table-header/cc-table-header.ts`:
   - Properties: `sort` (`none` | `ascending` | `descending`, default `none`), `disabled` (non-sortable header), `aria-label`, each with JSDoc. Figma's "Default" sort becomes `none`, so values match `aria-sort`.
   - Inner native `<button type="button">` with `delegatesFocus`; `click()` and host `aria-label` are forwarded; disabled host clicks are blocked.
   - Clicking cycles `none` → `ascending` → `descending` → `none` (three states, confirmed by the design team on 2026-12-02) and fires a bubbling `change` event (same convention as `<cc-pagination>` and `<cc-chip>`) after the update, so the reflected attribute and the cell's `aria-sort` are already current in the handler. Setting `sort` from code fires nothing. Keeping a single sorted column is the consumer's job (reset the other headers on `change`, as the story shows).
   - When the direct parent is a `<th>` or `[role="columnheader"]`, the component owns that cell's `aria-sort` and keeps it in sync (removed for `none`). It clears the attribute from the old cell when the header is removed or moved. Other parents (including a wrapper between the `<th>` and the header) are left alone; the JSDoc says to place it directly in the cell.
   - The arrow is a Material Icons Round glyph (`arrow_upward` / `arrow_downward`, `aria-hidden`), rendered only when sorted, at `--cc-icon-md`.
   - `disabled` renders a plain `<div part="header">` with the same label style, size and arrow instead of the button: full opacity, default cursor, no hover/pressed fill, not focusable, not exposed as a button (the `<th>` is named by the label). This departs from the house "disabled = 0.4 opacity" rule on purpose, per the design team. Host click listeners are still blocked and no `change` fires. `aria-sort` still follows `sort`.
   - Host is `display: block` and the button fills it (`width: 100%`), so it takes the column width; height is `--cc-unit-5x` (40 px). The label truncates with an ellipsis when the column is constrained (e.g. `table-layout: fixed`); in an auto-layout table the column grows to fit the label, like a native `<th>`.
   - Hover uses `--cc-surface-surface-highlight-transparent`; pressed uses `--cc-surface-surface-0` (Figma's explicit fill, instead of the house 0.7 opacity); focus is `:focus-visible` with `2px solid var(--cc-border-focus)`, offset 2 px.
4. Wrote `cc-table-header.stories.ts`: `Default`, `Ascending`, `Descending`, `Disabled`, `SortableTable` (a working three-column table with exclusive sorting) and `AllVariants` (sort rows × default/disabled columns, controls disabled). Every header sits in a `<th scope="col">`.
5. Wrote `cc-table-header.test.ts` (23 tests, 26 after the review).
6. Registered the component: `src/index.ts` export and the `./table-header.js` entry in `packages/components/package.json` (before `./custom-elements.json`). The README no longer has "What's inside" / "Project layout" sections, so nothing was added there.

## Verification

- `npm exec -w @codechem/components -- tsc --noEmit -p .`: passes.
- `npm exec -w @codechem/components -- vitest run`: 24 files, 540 tests pass (26 of them `cc-table-header`) after the review fixes.
- `npm run build`: passes.
- Visual check in Chrome (Storybook `components-table-header--all-variants`): label, arrows, spacing and disabled rows match the Figma screenshot; hover shows the translucent highlight with 8 px corners; a disabled header doesn't react to hover; Tab skips disabled headers and shows the green focus ring. On `components-table-header--sortable-table`, clicking Joined twice sorted descending, then clicking Name sorted ascending and reset the other headers, with `aria-sort` following on each `<th>`.
- Pressed state is only checked by test (computed background = `--cc-surface-surface-0`); it is not visible on the Storybook canvas because the canvas is also surface-0.
- Test note: Playwright's role heuristic treats a lone `<th>` without `scope` as a cell, so tests and stories use `scope="col"`.

## Left out

- **Non-sortable header style.** Figma only defines the interactive header; a plain `<th>` text style is not part of this set.
- **Alignment options** (e.g. right-aligned numeric columns). Figma only has start alignment.
- **A table component.** Sorting data, exclusive sort across columns and the table layout stay with the consumer.
- **Forced hover/pressed states in stories.** They are CSS pseudo-states, shown by interaction.

## Designer questions

1. ~~**Disabled looks identical to Default.**~~ Answered by the design team (2026-12-02): Disabled is a non-sortable header, a plain label with no states, not greyed out. Implemented in *Follow-up* below.
2. **Pressed fill equals the page background.** Pressed uses `Surface/surface-0`, which is the default app background, so on surface-0 pages pressing makes the hover highlight disappear rather than darken. Should Pressed use `Surface/surface-shade` or 0.7 opacity like other components?
3. **`radius-lg` is missing from the token export.** The set binds `radius-lg` (8 px), but `corner-radius.tokens.json` only has `radius` and `round`. Please re-export the corner-radius collection; the build uses `--cc-unit-1x` until then.
4. ~~**Sort cycle.**~~ Answered (2026-12-02): three states, default → ascending → descending → default. Implemented in the follow-up below.
5. **Icon style.** The icon instances use the "Outlined" Material style; the library uses Material Icons Round. The arrows look the same in both.

## Review

The `superpowers:requesting-code-review` skill is not installed in this environment, so a `general-purpose` reviewer agent was sent directly, with this doc as the spec, the SKILL.md conventions, the plan's Definition of Done, and `cc-tab`, `cc-link`, `cc-button`, `cc-pagination` and `cc-chip` for comparison. It worked in a scratch copy.

**Verdict:** approve after one Important fix. No Critical findings.

**Reviewer confirmed (by running code):** 23/23 component tests and 537/537 suite tests pass, `tsc` is clean; every `--cc-*` token exists, and `radius-lg` is indeed missing; the manifest lists `sort`, `disabled`, `aria-label`, `change`, the default slot and the `button` part; axe-core finds 0 violations on a three-column sortable table; column header and button names are exactly the label (no icon ligature leak); sort cycling, `change`, keyboard, `focus()`/`click()` forwarding, disabled blocking and truncation (arrow stays visible even in a 60 px column) all work; `aria-sort` on the `<th>` with a native button inside is the correct WAI-ARIA pattern. Mutation testing: 13 of 16 mutations caught.

| Severity | Finding | Fix or reason left |
|---|---|---|
| Important | `aria-sort` was left on the old cell when the header was removed, and on both cells after a move (two "sorted" columns). | Fixed: the component remembers its cell, clears it in `disconnectedCallback` and when the parent changes. |
| Important | No test covered reconnection; removing the `connectedCallback` sync passed every test. | Fixed: tests for removal and for moving between cells. |
| Minor | During `change`, the reflected `sort` attribute and the cell's `aria-sort` were still stale. | Fixed: `change` is dispatched after `updateComplete`; new test reads both in the handler. |
| Minor | Overwrites a consumer's `aria-sort`; no sync when a wrapper sits between `<th>` and the header. | Documented in the JSDoc: the header owns the cell's `aria-sort` and must be its direct child. `closest()` was not adopted, to avoid reaching into an outer table's cell. |
| Minor | Pressed uses `--cc-surface-surface-0` instead of the house 0.7 opacity. | Left: it follows Figma's explicit fill; raised as designer question 2. |
| Minor | No test for `font-variation-settings: 'YOPQ' 300`. | Fixed: asserted in the typography test. |
| Minor | `min-width: 0` on the button had no effect. | Fixed: removed. |
| Minor | `disabled` and `aria-label` had no JSDoc descriptions. | Fixed: one-line JSDoc on each. |

**Declined to judge (reviewer):** Figma fidelity (did not open Figma), the Storybook visual match and other themes, screen-reader spot checks, HTML/React sandboxes, and repo-wide Definition of Done gaps (no screenshot tests, Code Connect, changesets or docs-page guidance anywhere yet). Designer questions were left as product decisions.

**After the fixes:** `tsc` passes; 24 files, 540 tests pass (26 for `cc-table-header`); `npm run build` passes. Three fresh mutations (no connect sync, no disconnect cleanup, dispatch before update) each fail at least one new test.

## Follow-up: disabled is a non-sortable label (2026-12-02)

The first build dimmed a disabled header to 0.4 opacity (house rule). The design team clarified that Figma's Disabled variant is a non-sortable header: just a label, no hover/pressed/focus states, not greyed out, which is why it looks identical to Default in Figma.

- `disabled` now renders a plain `<div part="header" class="header">` instead of a disabled `<button>`. Same 40 px box, padding, label style and arrow; full opacity, default cursor, no hover or pressed fill; not in the tab order; no button in the accessibility tree.
- `aria-label` only applies to the sort button, so it is not used when `disabled` (JSDoc says so).
- Tests: replaced the "dims to 0.4" test with full-strength style, plain-label (no button role, `columnheader` named by the label, arrow and `aria-sort` kept), tab-order and no-pressed-fill tests. Mutations caught: re-adding 0.4 opacity fails 1 test; rendering the button when disabled fails 6.
- Verification: `tsc` passes; 24 files, 543 tests pass (29 for `cc-table-header`).

## Follow-up: three-state sort cycle (2026-12-02)

The first build cycled none → ascending → descending → ascending, so a click never returned to unsorted. The design team confirmed three states: default → ascending → descending → default.

- `nextSort.descending` is now `none`; a third click hides the arrow and removes the cell's `aria-sort`. JSDoc updated.
- `SortableTable` story restores the original row order when a column returns to unsorted.
- Tests: the cycle test now expects `ascending, descending, none, ascending`; a new test checks the arrow disappears and `aria-sort` is cleared on the return to unsorted.
- Verification: `tsc` passes; 24 files, 544 tests pass (30 for `cc-table-header`).

## Follow-up: Storybook docs page and guides (2026-12-02)

- `apps/storybook/src/docs/component-guides.ts`: added the `cc-table-header` guide (summary, usage, accessibility, a live three-column `<table>` example, a `change` handler that keeps one sorted column, related links, a `sort` note). This fills the Usage, Accessibility and import sections of the Docs page.
- `apps/storybook/tests/documentation.test.mjs`: the component docs count is now 22.
- `GettingStarted.mdx`: Table header added to the "Browse or filter a collection" row. `FormsAndEvents.mdx`: a `change` / `element.sort` row in the events table, and table headers added to the list of components that don't submit state.
- Not changed: the docs page's live event inspector reads `checked`, `page`, `value` or `selected`, so it shows `cc-table-header → change` without the sort value.
- The website (`apps/site`) is not updated: it uses the published packages, so it needs a components release first.
- Verification: `npm run build`, `npm run build-storybook` and `npm run test:docs -w @codechem/storybook` (12/12) pass.
- Fix: the focus ring was clipped in the docs live example. The docs stylesheet turns every `.sbdocs-content table` into a scrolling block (`display: block; overflow-x: auto`) for Markdown tables, which cut off the outline. `docs.css` now gives tables inside `.cc-example-controls` normal `display: table`, as `.cc-table-scroll` tables already have; the example container still scrolls horizontally. Checked in Chrome; `test:docs` 12/12 pass.
