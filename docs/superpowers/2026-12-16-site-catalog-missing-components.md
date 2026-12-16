# Site catalog: the four missing components

## Goal

The site showed "19 components" after the components 0.1.0 release, while the package ships 23. The count comes from the hand-written catalog in `apps/site/src/catalog.ts`, not from the package, so the bump to 0.1.0 didn't change it. This change adds the four components that were never listed: Avatar, Navigation drawer, Table and Table header.

## What changed

- **`apps/site/src/catalog.ts`**
  - Navigation drawer is added to the **Navigation** group.
  - A new **Data display** group, placed before Overlays, holds Table, Table header and Avatar.
  - Each entry has a hint, a summary and a live demo, like the existing entries. The Storybook links follow the usual `components-<slug>--docs` pattern.
- **`apps/site/src/scripts/site.ts`**
  - `cc-table` and `cc-navigation-drawer` take their data as properties (`columns`/`rows`, `items`), not attributes.
  - Their demos are marked `data-demo="table"` / `data-demo="navigation"`, and the script fills them in, the same way the pagination demo gets its total through `data-total`.
- **`apps/site/src/pages/components.astro`**, styles for the new demos:
  - the table and the table-header row fill the cell width;
  - the header `<th>` cells have no padding;
  - the drawer is scaled to 70 % with `zoom`, as the calendar is scaled to 55 %, so it fits the 16rem stage. It scrolls only when a group is opened.
  - The drawer's height cap is `max-height: 20rem`, which at 0.7 zoom is the stage's 14rem content height. A percentage didn't work: the stage is a wrapping flex row, so `max-height: calc(100% / 0.7)` didn't resolve, and the opened drawer spilled out of the card. That was caught in review and fixed.

The home page and the components page read the count from the catalog (`entries.length`), so both now say 23.

Demo content:
- **Table:** two rows (John Doe, Jane Roe). Table rows are 80 px high, as in Figma, and three rows don't fit the stage.
- **Drawer:** three items, one of them a group with two children.
- **Avatar:** three sizes; the large and medium ones show their notification badge.

## Verification

- `npm run build -w @codechem/site` passes with Node 26, the version in `.nvmrc` (Astro no longer accepts Node 22.23.2). The built pages say "23 components on npm" and "23 components, each live".
- In the built site, served with `astro preview`:
  - every new demo fits its cell;
  - clicking a table header sorts the table;
  - the table header cycles its sort;
  - drawer items can be selected, and the Absence group opens and scrolls inside the card;
  - measured, closed and open, at 1440 px and 573 px wide: every new demo stays inside its card, and the page doesn't scroll sideways;
  - the avatars render in all three sizes.

## Not changed

The catalog is still hand-written, so a new component has to be added to it by hand. Deriving the count from the package's `custom-elements.json` would prevent this happening again. That's a separate change.

## Follow-up: navigation drawer demo without scrolling

The first version capped the drawer's height and let it scroll inside the card when the Absence group opened. The scrollbar looked bad, so the demo is now sized so that its tallest state fits.

- **Measured at full size:** 16 px padding, a 27 px logo row, two 40 px gaps, 48 px per item and a 48 px collapse button. A drawer with three items and a two-item group is 423 px open, while the card has 224 px of room.
- **Demo content** (`scripts/site.ts`): Projects, and an Absence group with one sub-item, Requests.
  - Closed: 271 px.
  - Open or as the rail: 319 px.
  - At the existing 0.7 zoom the tallest state is 223 px, so it fits.
- **Styles** (`components.astro`): the `max-height` and `overflow: auto` are gone, so the drawer can't scroll. A comment records the 319 px budget, so nobody adds items that no longer fit.
- **Verified in the built site:** with the group open, and collapsed to the rail, the drawer stays inside the card (148–372 px within 132–388 px) and doesn't scroll. Nested groups and the collapse button are still in the demo.

## Follow-up: CodeChem logo in the drawer demo

The drawer demo's `logo` slot showed the plain text "CodeChem", and the rail's `logomark` slot showed "CC". Both now use the site's logo:

- **`catalog.ts`** imports `components/Logo.astro?raw`, the same SVG the header uses, so there's one source.
  - The `logo` slot shows the mark plus "CodeChem", styled like the header brand (bold, `.logo` mark).
  - The `logomark` slot shows the mark alone.
- **`components.astro`:**
  - `.drawer-brand` sets the mark to 1.4rem and the text to bold.
  - `vertical-align: top` keeps the drawer's logo row at 27 px. Without it, the drawer's own inline wrapper added baseline space (34 px), and the open drawer stuck 2 px into the card's padding.
- **Verified in the built site:** the logo row is 27 px; with the group open, the drawer is 319 px unscaled and fills the card's content box exactly (106–329 px within 106–330 px) without scrolling. The rail shows the mark only.
