# Fixes from the review of 0.0.6 to 0.1.3

## Goal

Fix the 13 findings from reviewing every library change between v0.0.6 and components 0.1.3 / tokens 1.0.0.

## What changed

| # | Finding | Fix |
|---|---|---|
| 1 | Link and selected Chip stayed green in every brand; Link had about 1.5:1 contrast in Light | Both use `--cc-accent-high-contrast`, the role mapping decided on 2026-12-02 |
| 2 | Components 0.1.3 was a patch but moved the tokens peer range from `^0.1.1` to `^1.0.0` | `pin-tokens.mjs` fails such a release unless it is a breaking bump |
| 3 | Enter submitted past a disabled submit button and sent no `submitter` | `shared/implicit-submit.ts` clicks the form's default button, or does nothing when it is disabled |
| 4 | Button and Radio group ignored `<fieldset disabled>` | Both implement `formDisabledCallback` |
| 5 | Table cell state stayed in place when the rows changed | New `rowKey` / `row-key` |
| 6 | Table rows were typed as `object`; types missing from the main entry | `CcTable`, `TableColumn` and `TableRowClickDetail` are generic, `any` by default; types exported from the index |
| 7 | Lists showed as "redblue", dates as the full JavaScript string | Comma-separated lists, medium local dates, empty cell for an invalid date |
| 8 | Clickable rows had no role | A visually hidden button per row |
| 9 | Checkbox, Switch, Radio group and Calendar reset silently | They fire `input` and `change` when the value changed |
| 10 | Tooltip text never wrapped | At most 320px wide, and never wider than the window |
| 11 | The site said there are no fonts to load | It shows the `fonts.css` import |
| 12 | Native controls ignored the theme | `--cc-color-scheme` in tokens, used by the components with native controls or scrollbars |
| 13 | Breaking releases had no upgrade steps; the Alert redesign was listed as Maintenance | The PR check requires `BREAKING CHANGE:`; a `chore:` that changes shipped code is listed under Other changes; the components README has an Upgrading section |

Also fixed: with TypeScript 5 and `skipLibCheck: false`, 12 components failed the app's type check, because the inferred type of `shadowRootOptions` copied a newer DOM type into our declarations. It is now annotated as `ShadowRootInit`, and a script test keeps it that way.

## Website review

| Finding | Fix |
|---|---|
| Tabs ignored the arrow keys | `cc-tab` handles arrows, Home and End in a `role="tablist"` |
| Fonts came from Google | The site imports `@codechem/components/fonts.css` |
| Component cards were uneven | Cards share their rows through CSS subgrid; descriptions use the full width |
| The Calendar preview was shrunk to 55% | Full size, 75% on phones up to 384px wide |
| Copy results were silent, names did not match the text, icon covered code | Status message for success and failure, names include the visible text, code scrolls beside the button |
| Tabs were cut off | Shorter labels in the preview, tighter tabs on phones |
| Old sample versions | The home page shows the installed version |

## Decisions

- **`cc-tab` clicks the tab it moves to**, so existing click listeners keep working. It acts after the app's own listeners and stops if one called `preventDefault()`. Every tab stays reachable with Tab, because a tablist may have no selected tab.
- **`rowKey` is opt-in.** Keying by row object would fix paging, but an app that copies its rows on every keystroke would lose focus in its inputs. Duplicate or missing keys log one warning and fall back to the position.
- **Enter without a submit button still submits**, as decided on 2026-12-09.
- **Text fields still fire only `input` on reset.** The other controls also fire `change`, because apps listen to `change` on them.
- **The page keeps its own `color-scheme`.** Setting it on `:root` would turn the canvas of apps with an unstyled background black.
- **A row button instead of `role="button"` on the row**, which would remove the row and its cells from the table for screen readers.

## Release

`packages/tokens` changed, so release tokens (1.0.1 or 1.1.0) before components. Components changes behaviour, so release it as 0.2.0.
