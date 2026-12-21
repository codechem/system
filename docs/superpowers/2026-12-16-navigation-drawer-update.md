# Navigation drawer update (`<cc-navigation-drawer>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-navigation-drawer`, bucket **Style tweak** ([triage](2026-12-03-component-triage.md), [designer fix list](2026-12-07-designer-fixes.md)). Align the drawer with the new Figma file (`v85quD774pp0PKYMRdMVb7`) without changing its API. It's part of the `accent-light` remap group.

It was prompted by the site demo: an open group looked cut in two between its header and its sub-items.

## What changed in Figma

The item spec is `Navigation Menu Item` (`937:223`, decision 11). The open-group panel comes from the FINAL composition (`5269:10970`).

| Part | Figma | Code before |
|---|---|---|
| **Open group** | one panel: `Surface/surface-1`, radius `Unit/0,5x` (4 px), 4 px gap between the header and the sub-list. The header and sub-items sit on it. | The header had its own background and 8 px corners. The sub-list had a separate square background, with no gap. The header's rounded bottom corners showed the drawer surface, which looked like a cut. |
| Hover (every item, every state) | `Surface/surface-highlight-transparent` | `surface-1`; `surface-0` on selected items, open headers and sub-items |
| Selected label and icon | `Accent/high contrast` | `--cc-accent-light` (the old green) |
| Selected sub-item fill | `Surface/surface-1` | `surface-0` |
| Icons | Primary `Text/medium-emphasis`, Secondary `Text/low-emphasis` | Inherited the label colour. This mismatch was there before the update. |
| Labels, item padding, 48 px rows, the item `radius`, drawer width and gaps | unchanged | unchanged |

## What changed in code

`packages/components/src/navigation-drawer/cc-navigation-drawer.ts`:

- **Markup:** a group's `<li>` gets `class="group"` and, while open, `data-open`. There is no other markup or API change.
- **Open group:** `.group[data-open]` is a flex column with `gap: var(--cc-gap-gap-0-5)`, `border-radius: var(--cc-unit-0-5x)` and a `--cc-surface-surface-1` background. The sub-list's own background is removed.
  - The header keeps its `surface-1` fill, now the same colour as the panel, so its corners no longer show.
  - The radius uses `--cc-unit-0-5x`, as decision 11 says; `radius-sm` equals `radius-lg` in Soft and Sharp, so it isn't a 4 px token.
  - **Rows inside an open group use the panel's 4 px radius too** (`.group[data-open] .item`). At first they kept the item `radius` (8 px). An 8 px hover highlight on a 4 px panel looked different from the pressed state: pressing dims the row to 70 %, so the panel's 4 px corners showed through. With matching corners, hover and pressed have the same shape. Rows outside an open group keep 8 px. Figma still mixes the two (FINAL panel 4 px, Navigation Dropdown Menu `radius`), which is already in the designer list as Navigation decision 3.
- **Hover:** every item, including selected items, open headers and sub-items, uses `--cc-surface-surface-highlight-transparent` as the token is. The double-transparency question (rule A3 of the designer fix list) stays open. The collapse button keeps its `surface-1` hover.
- **Selected:** the label and icon are `--cc-accent-high-contrast`, at both levels. A selected sub-item takes the `surface-1` fill shared with selected primary items.
- **Icons:** `--cc-text-medium-emphasis` on primary items and `--cc-text-low-emphasis` on sub-items, except selected ones.
- **Font:** `font-family` moves to `--cc-typeface-font-family`, from the deprecated alias.

`cc-navigation-drawer.test.ts`: the four tests that encoded the old colours (`accent-light`, the `surface-0` hovers, the sub-list background) are replaced by 9 tests of the new spec. There are 25 tests in total.

- The selected item and its icon are accent on `surface-1`.
- Primary and sub-item icon colours.
- The hover fill on a plain item, a selected item and a group header.
- The open-group panel: one `surface-1` background, 4 px radius, a 4 px gap from header to sub-list, a transparent sub-list, and a header the same colour as the panel.
- The panel shows only while the group is open, including after it closes again.
- An open group's header and sub-items take the panel's 4 px radius, while other items keep 8 px.
- A selected sub-item stays accent, and a hovered sub-item is highlighted.

## Verification

- `tsc --noEmit` passes, and so do `npm run build`, 25 files with 649 component tests (25 for `cc-navigation-drawer`), `build-storybook` and the Storybook docs tests (12/12). All of these ran on Node 26 (`.nvmrc`).
- Mutations, each caught by at least one test:
  - selected back to `accent-light`
  - selected icon not accent
  - hover back to `surface-1`
  - no panel
  - panel radius 8 px
  - panel without the gap
  - panel drawn while closed
  - icons inheriting the label colour
  - sub-item icons on `medium-emphasis`
  - a selected sub-item's icon on `low-emphasis`
  - sub-item hover back to `surface-0`
  - rows in an open group keeping the 8 px radius
- In Storybook (All variants):
  - Dark:
    - an open group is one continuous panel, with no cut under the header;
    - hovering the header or a sub-item highlights just that row;
    - icons are dimmer than the labels;
    - Tab shows the green focus ring on a sub-item;
    - the rail looks as before.
  - Light: a pale panel, and a dark-green selected item.
- No pixel diff against the baseline: the baseline PNGs are no longer available, so the check was visual, as agreed.

## Reaching the site

The site uses the published package. This change shows on system.codechem.dev only after a components release, then the site bump PR.

## Awaiting designer (from the fix list, not coded)

- The double transparency of the hover fill (rule A3).
- Should the collapsed rail show a hover tooltip?
- There are no Pressed, Focused or Disabled item states. Code keeps 70 % opacity and the shared focus ring.
- The FINAL panel is built from a duplicate set and detached components (Navigation fix 2), and FINAL binds remote variables (rule A5).
