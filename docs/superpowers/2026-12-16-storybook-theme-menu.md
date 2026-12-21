# Storybook: Theme menu for the component stories

## Goal

The Theme menu was removed during the tokens sync because the stories weren't ready for Light. Alert, Button, Tooltip, Checkbox, Radio and Tabs now support Light, so the menu is back, limited to the component stories. Docs pages stay Dark.

## Why the docs pages stay Dark

Earlier, setting `data-cc-theme="light"` on a docs page gave light text on light backgrounds. A docs page mixes two kinds of styling:
- `docs.css`, which uses `--cc-*` tokens and turns light;
- Storybook's own blocks (the args table and the docs UI), which take fixed Dark colours from `src/theme.ts`, with light text.

Making the docs pages follow the theme would also need a Light Storybook theme. That's out of scope; the component canvas is what people need to check in Light.

## What changed

`apps/storybook/.storybook/preview.ts`:

- **A `theme` toolbar menu:** `dark` (default) and `light`, with the `mirror` icon, next to Radius and Font. Brand stays out until every component is updated.
- **The decorator** sets `data-cc-theme="light"` only when `viewMode === 'story'`. In docs mode, which includes stories embedded in autodocs pages, it removes the attribute.
- **A `docsPrepared` channel listener** removes the attribute before every docs page renders, MDX pages included. MDX pages run no decorator, so without it a Light story would leak into the next docs page.
- The story canvas background already follows the tokens (`body.sb-show-main` uses `--cc-background` in `preview-head.html`), so it turns light with the components.

`apps/storybook/src/docs/Tokens.mdx`: the Modes section now describes the Theme menu, instead of saying it isn't in the toolbar.

## Verification

In the running Storybook, using the toolbar and in-app navigation:
- Button and Text input All variants in Light: a light canvas, with readable components.
- Switching Light → Dark → Light in story view applies straight away.
- With Light selected:
  - the Button and Text input docs pages stay Dark, args table included, with readable text;
  - the Getting started MDX page stays Dark.
- Going back from a docs page to a story brings Light back.
- `build-storybook` passes, and so do the Storybook docs tests (12/12).

## Known in Light

Components not updated to the new Figma file yet may look off in Light. Chip and Link still use the fixed `--cc-accent-light`, and the others have some old bindings. Each one's Step 3 update fixes this. The Navigation drawer is fixed on `component/navigation-drawer`.
