# Component triage against the new Figma file

## Goal

Step 2 of [the Figma update workflow](../figma-update-workflow.md): for every component, decide how much work the new file (`v85quD774pp0PKYMRdMVb7`) means, before anyone edits code. Old file: `K7Z7bb2IjqiyDjik5qjEoN`. Tokens were already synced ([tokens sync](2026-12-02-tokens-sync.md)).

## Method

- Every component set on the component pages of both files was fingerprinted: variants, properties, layers, sizes, padding, gap, radius, fills, strokes, text bindings and instances. Bound values were compared by **variable ID**, not by their resolved numbers, so changes that the token sync already covers (a renamed variable, a new token value such as `radius` 4 → 8px) do not count.
- Sets with a different fingerprint were inspected variant by variant (all variants for the form controls; representative variants for the 540-variant Button and 360-variant Icon Button sets) and compared with `packages/components/src/<name>/cc-<name>.ts`.
- Read-only: nothing was changed in either Figma file or in the code.

Unchanged between the files: Scrollbar, the Alert action and close buttons, List item's status priority, the navigation drawer's logo, collapse button and dropdown, the number stepper's inner stepper, and the text input's info icon.

## Summary

| Bucket | Components |
|---|---|
| Unchanged | Table |
| Token-only | Accordion, Avatar |
| Style tweak | Alert, Button, Calendar, Checkbox, Chip, Dialog, List item, Navigation drawer, Number input stepper, Radio group, Search bar, Switch, Tabs, Table header, Text input, Textarea |
| Structural | Badge, Link, Pagination, Tooltip |
| New component | Favourite button, Split button, Scrollbar |

Compared with the product owner's list (new: Favourite Button, Split Button, Scroll Bar; improve: Navigation Menu, Pagination, Text Input):

- All six are confirmed. Two need less than expected: the Navigation Menu keeps its API (CSS only), and Text Input's only visible change is the field colour.
- Not on that list, but Structural: **Link** (Extra small size), **Badge** (trailing icon) and **Tooltip** (supporting text).
- Not on that list: every Style tweak above. Most of them are the planned `accent-light` remap plus a few new bindings (`radius-lg`, `surface-control-input`, `text-constant-white`).
- Missing building block: **a dropdown/menu component**. Split button and the new Pagination "Results" type both open one, and the library has none yet.

## Per component

### Structural

**Badge** (`cc-badge`)
- New trailing icon on Text badges ("Show trailing icon", default `info`), 14 × 14 px, unbound.
- Gap between label and icon 8 → 4 px, unbound.
- Code: a trailing-icon slot, `gap` 4 px (`--cc-gap-gap-0-5`), icon 14 px.

**Link** (`cc-link`)
- New size **Extra small**: label/s, medium weight, icon-xs. Add `size="extra-small"`.
- "Show link icon" became "Show Trailing icon"; new "Show Leading Icon". The existing `leading` slot and `hide-icon` already cover both, so no attribute is renamed.
- Colour: `--cc-accent-light` → `--cc-accent-high-contrast` (label, icon, hover underline).

**Pagination** (`cc-pagination`)
- New type **Results**: "Showing [50 ▾] of 250 results". Needs `type="results"`, a page-size options property and an event when the page size changes. The dropdown needs a menu/select (see above).
- Current page (Numbers): background `--cc-surface-control-input` and a 1px `--cc-border-subtle` inside border.
- Arrows (Pages): the same 1px inside border.

**Tooltip** (`cc-tooltip`)
- New **supporting text** under the label: `--cc-text-inverse-low-emphasis`, label/s. Needs a slot or attribute.
- Layout becomes a column with a 2 px gap; height hugs the content instead of a fixed 28 px.
- Colours: background → `--cc-surface-surface-floating`, text → `--cc-text-inverse` (already recorded as a triage note in the tokens sync).

### Style tweak

**Alert**: radius → `--cc-radius-lg`. Subtle title and description: `--cc-alert-<kind>-contrast` → `--cc-alert-<kind>-highest-contrast`. This also fixes the white-on-pale Subtle alerts in the Light theme.

**Button** (`cc-button`, including icon-only)
- Filled Primary and Destructive label/icon → `--cc-text-constant-white` (today `text-high-emphasis`, which turns dark in Light).
- Outlined/Text Primary label, stroke and icon → `--cc-accent-high-contrast` (the `accent-light` remap). Their hover tint 60 % → 50 %.
- Secondary hover (Filled, Outlined, Text) → `--cc-surface-surface-1`. Pressed keeps the transparent tint.
- Accent icon-only (`variant="accent"`) icon → `--cc-accent-high-contrast`.

**Calendar**: picker and month-list option radius → `--cc-radius-lg`; a new drop shadow in `--cc-shadow-default` on the picker and month list (read the shadow offsets in Figma first).

**Checkbox**, **Radio group**, **Tabs**: selected colour `--cc-accent-light` → `--cc-accent-high-contrast`.

**Chip**: selected stroke and icons → `--cc-accent-high-contrast`. Selected Filter chip label → `--cc-text-high-emphasis`; selected Input chip label stays `accent-contrast`.

**Dialog**: background `--cc-surface-surface-1` → `--cc-surface-surface-2`; radius → `--cc-radius-lg`.

**List item**: radius → `--cc-radius-lg`; hover and pressed add a 1px `--cc-border-subtle` inside border.

**Navigation drawer** (the "Navigation Menu" design)
- The final design ("Navigation Drawer FINAL") is the same drawer with the same API: `items` (one level of children), `collapsed`, the selected path, `select`/`change`. No new attributes.
- Item hover → `--cc-surface-surface-highlight-transparent`. Selected label → `--cc-accent-high-contrast`.
- An opened group becomes a panel: `--cc-surface-surface-1`, 4 px radius, 4 px gap between header and sub-items.

**Number input stepper**: field background → `--cc-surface-control-input`; the stepper buttons keep `surface-2`.

**Search bar**: field background → `--cc-surface-control-input`; hover → `--cc-surface-surface-2`; height 40 → 36 px (no 36 px token).

**Switch**: thumb off → `--cc-palette-gray-400`, thumb on → `--cc-palette-white`.

**Table header**: radius `--cc-unit-1x` → `--cc-radius-lg` (same 8 px by default; differs under Sharp and Round).

**Text input**: field background `--cc-surface-surface-2` → `--cc-surface-control-input`. Nothing else visible changed in the file.

**Textarea**: Figma adds a Disabled state, which the code already has. Field radius → `--cc-radius-lg`; field background → `--cc-surface-control-input` (Enabled uses a 50 % `surface-2-transparent` in Figma, see questions).

### Token-only and unchanged

**Accordion**: nothing required. **Avatar**: nothing required. **Table**: built from the Absence Platform file; follows the table header.

### New components

- **Favourite button**: a toggle icon button, Empty/Filled × Default/Hovered/Focused/Pressed/Disabled.
- **Split button**: a Filled Primary button joined 2 px apart to a filled icon button with a chevron (Opened/Closed). Opens a dropdown list (Control/Input background, `radius-lg`, `shadow-default`, list items with checkboxes). Builds on `cc-button` plus a menu component.
- **Scrollbar**: an 8 px pill thumb in `--cc-surface-surface-2-transparent` on an empty track, positions top/center/bottom only, no hover or active states. Likely better as a shared CSS scrollbar style than as a `<cc-*>` element.

## Cross-cutting

- **`accent-light` remap.** Checkbox, Radio, Tabs, Chip, Button, Link and Navigation drawer all move to `--cc-accent-high-contrast`, as the tokens sync planned. The Figma link underline is `high contrast` when hovered, while the tokens decision said `highest contrast` (question 1).
- **`surface-control-input`** is the new field background for Text input, Search bar, Number stepper, Textarea, the Pagination current page and the Split button dropdown.
- **`radius-lg`** replaces `radius` on Alert, Calendar, Dialog, List item, Textarea and Table header.
- **Light theme.** The Alert, Button and Tooltip changes are what make those components readable in Light. The Storybook Theme menu can come back once they land.

## Designer questions

As raised by the triage. The answers, and which ones stay open, are in [Decisions](#decisions-2026-12-03).

1. **Link underline:** Figma's hovered underline is `Accent/high contrast`; the tokens decision said `highest contrast` for link underlines. Which one?
2. **Invisible borders:** many states gained a 1px `Border/subtle` stroke at 0 % opacity (inputs, Filled buttons and chips, Pagination). Placeholder for a real border, or should it stay hidden?
3. **Two `Surface/surface-highlight` variables** (gray-500 and gray-600) now exist in Color Tokens; some components moved from one to the other. The token export carries only the gray-600 one. Which is canonical?
4. **Search bar:** 36 px height with 8 px padding and a 24 px icon (40 px of content). Should the padding drop to 6 px?
5. **Textarea:** Disabled looks identical to Enabled (no dimming). The Pressed state's gap is bound to `radius-lg`. Enabled uses `surface-2-transparent` while Text input uses `Control/Input`.
6. **Number stepper:** field and stepper buttons now have different base fills. Intended?
7. **Badge:** the trailing icon is 14 px (no icon token) and the 4 px gap is unbound.
8. **Tooltip and Chip fonts:** some labels bind `font-family` directly instead of `Typeface/font-family`. Intended?
9. **Chip:** selected Filter labels are high-emphasis but selected Input labels are accent-contrast. Intended?
10. **Pagination Results:** which page-size options, and does it sit next to the Numbers type?
11. **Navigation:** is "Navigation Drawer FINAL" canonical, given there is no collapsed FINAL? Should the open-group panel use a radius token instead of `Unit/0.5x`?
12. **Scrollbar:** are hover and horizontal variants needed?

## Decisions (2026-12-03)

Step 2 is closed. The decisions below were verified read-only in the new Figma file by the reviewer.

### The 12 questions

1. **Link underline. Closed.** Both readings were right. At rest the underline is `Accent/highest contrast` (`--cc-accent-highest-contrast`), on hover `Accent/high contrast` (`--cc-accent-high-contrast`), and Pressed turns label, icon and underline to `Accent/Main` (`--cc-accent-main`). Code all three states.
2. **Invisible borders. Open (designer: placeholder or delete).** A `Border/subtle` stroke at 0 % paint opacity renders nothing; do not code it. Before coding any "1 px inside border" (Pagination current page and arrows, List item hover and pressed), read the stroke paint's opacity and code the border only when it is above 0.
3. **surface-highlight. Closed.** Color Tokens has exactly one `Surface/surface-highlight` (`VariableID:5125:21162`; gray/600 in Dark, gray/50 in Light), and it is the exported `--cc-surface-surface-highlight`. No gray-500 variant exists in the file's local collections. Use the exported token everywhere. A layer bound to anything else is a remote or stale variable: record its variable ID and layer in the component's write-up and map it to the same token. Seen in this triage: `VariableID:182:12370` (the old id) on the Pagination arrows, the Filled Secondary button background and the Avatar icon background before they moved to `5125:21162`.
4. **Search bar. Closed.** Height 36 px fixed, icons 24 px, padding 6 px vertical and 8 px horizontal. States as bound: hover `--cc-surface-surface-2`, pressed `--cc-surface-surface-highlight`, focused `--cc-border-focus`.
5. **Textarea. Open for the designer; decided for code.** Mirror `cc-text-input` state for state: field background `--cc-surface-control-input` in every state, the same hover treatment as `cc-text-input`, focus `--cc-border-focus`, radius `--cc-radius-lg`, gap stays `--cc-gap-gap-1` (the `radius-lg` gap binding on Pressed is a slip). Disabled and Pressed follow the house rules (opacity 0.4 with `not-allowed`; opacity 0.7). Ignore the 50 % `surface-2-transparent` fill on Enabled and Disabled.
6. **Number stepper. Closed.** Follow Figma as bound: field `--cc-surface-control-input` and stepper buttons `--cc-surface-surface-2` at rest, both `--cc-surface-surface-highlight` on hover and pressed, both `--cc-border-focus` when focused.
7. **Badge. Open (designer note).** Trailing icon 14 px as a raw value in a private `--_icon-size` (no token exists; the skill allows this). Gap `--cc-gap-gap-0-5`. An `icon-2xs` token would remove the raw value.
8. **Fonts. Open (designer note, no code impact).** `font-family` (Typography Style) and `Typeface/font-family` (Typography) resolve to the same family in every font mode. Code always uses `var(--cc-typeface-font-family)`.
9. **Chip. Open (designer note).** The selected label is `--cc-text-high-emphasis` for Filter and Input chips in every state. The `Accent/contrast` label appears only on Input Chip Focused variants, which is an inconsistency: focus adds the outline and nothing else.
10. **Pagination Results. Closed.** Build it now without a menu component: `type="results"`, attributes `page-size`, `page-sizes` (comma list, default `"10,25,50"`) and `total`. The picker is a native `<select>` inside the shadow root styled with `--cc-surface-control-input`, `--cc-text-medium-emphasis` and the chevron icon; "Showing" and "of N results" use `--cc-text-low-emphasis`. Fire `cc-page-size-change` (bubbles, composed, `detail: { pageSize }`). Results is a third type beside Pages and Numbers, not a combination.
11. **Navigation drawer. Open (designer note: a `radius-xs` token).** The Navigation Menu Item set (937:223, 24 variants including View=Collapsed) is the spec for item states; "Navigation Drawer FINAL" (5130:19421) is the composition reference only. Keep the API. The open-group panel keeps `--cc-unit-0-5x` (4 px): `radius-sm` equals `radius-lg` in the Soft and Sharp modes, so it is not a 4 px token.
12. **Scrollbar. Open (designer: hover and horizontal variants).** Not a `<cc-*>` element. Ship it as a shared stylesheet (`packages/components/src/shared/scrollbar-styles.ts` plus a documented CSS class) in the new-components wave. Horizontal comes for free; no hover state.

Closed: 1, 3, 4, 6, 10. Carried as open designer questions in the component write-ups, without blocking: 2, 5, 7, 8, 9, 11, 12.

### Scope and order for Step 3

- **Order:** Style tweaks first, starting with **Alert, Button and Tooltip**, because they make the Light theme readable and let the Storybook Theme menu come back. Then the `accent-light` remap group (**Checkbox, Radio group, Tabs, Chip, Link**), then the remaining Style tweaks, then **Badge and Pagination**. Tooltip and Link are Structural but small, so they stay in those slots.
- **One component per branch and PR**, as the workflow says. Each PR: Step 3 of `docs/figma-update-workflow.md`, the `create-cc-component` skill sections 2 and 6, a `docs/superpowers/<date>-<name>-update.md` write-up, and the section 8 review only for Structural components.
- **New components** (Favourite button, Split button with its menu, Scrollbar styles) are a separate wave through `create-cc-component`, after every Step 3 PR is merged and a components release is tagged. Not in a Step 3 branch. The menu component is a prerequisite for Split button only.
- **Badge radius:** the new Radius Style variable `Badge/BadgeRadius` is in the token export as `--cc-badge-badge-radius` (2 px in Soft and Round, 0 in Sharp); use it for the badge radius.

## Not verified

- Light-theme rendering in Figma; shadow x/y offsets (Calendar, Split button dropdown).
- Button and Icon Button: representative Medium variants only; Chip: Selected + Enabled Filled background, Dragged and Disabled states; Alert: the Subtle icon colour.
- Navigation: hovered Secondary items, the Menu sets for Talent, Finance and Inventory (other pages).
