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
