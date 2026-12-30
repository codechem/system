# @codechem/tokens

Design tokens for the CodeChem design system, as CSS custom properties: colours, typography, spacing, radius and icon sizes. They are exported from the CodeChem Figma Variables and built with [Style Dictionary](https://styledictionary.com).

If you use [`@codechem/components`](https://www.npmjs.com/package/@codechem/components), you already have these: the components install and load them. Install this package on its own to use the tokens without the components. If you use both, add this package to your app and keep it at a version the components accept; npm stops with an `ERESOLVE` error otherwise.

## Install

```sh
npm install @codechem/tokens
```

## Use

Import the stylesheet once. It defines every token on `:root`:

```js
import '@codechem/tokens/tokens.css';
```

Then use the tokens in your CSS:

```css
.card {
  background: var(--cc-surface-surface-1);
  color: var(--cc-text-high-emphasis);
  padding: var(--cc-padding-padding-3);
  border-radius: var(--cc-radius);
  font-family: var(--cc-typeface-font-family);
}
```

The typeface token names **Kumbh Sans**. `@codechem/components` bundles it; if you use the tokens without the components, load Kumbh Sans yourself, for example from Google Fonts.

### As a constructable stylesheet

`@codechem/tokens/sheet.js` exports the same CSS as a string, wrapped in `@layer cc-tokens`, for adding to `document.adoptedStyleSheets` or a shadow root:

```js
import { css } from '@codechem/tokens/sheet.js';

const sheet = new CSSStyleSheet();
sheet.replaceSync(css);
document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
```

Because of the layer, any unlayered CSS of yours overrides these values without `!important`.

## What's inside

| Group | Examples |
|---|---|
| Surface and background | `--cc-background`, `--cc-surface-surface-0` … `--cc-surface-surface-2` |
| Text | `--cc-text-high-emphasis`, `--cc-text-medium-emphasis`, `--cc-text-disabled` |
| Border and divider | `--cc-border-medium-contrast`, `--cc-border-focus`, `--cc-divider-low-contrast` |
| Accent | `--cc-accent-main`, `--cc-accent-highest-contrast`, `--cc-accent-contrast` |
| Alert and status | `--cc-alert-error-main`, `--cc-status-blue-high-contrast` |
| Palette | `--cc-palette-gray-800`, `--cc-palette-green-600` |
| Typography | `--cc-text-size-body-md`, `--cc-line-height-body-md`, `--cc-font-weight-semi-bold` |
| Spacing | `--cc-padding-padding-3`, `--cc-gap-gap-2`, `--cc-margin-margin-1` (on an 8px unit) |
| Radius | `--cc-radius`, `--cc-radius-sm`, `--cc-radius-lg`, `--cc-round` |
| Brand | `--cc-brand-main`, `--cc-brand-light` (what the accent colours point at) |
| Icon sizes | `--cc-icon-sm`, `--cc-icon-md` |
| Motion | `--cc-motion-fast`, `--cc-motion-base`, `--cc-motion-slow`, `--cc-motion-ease`, `--cc-motion-blur` |

Prefer the semantic tokens (surface, text, border, accent, …) over the palette. The full list is in `dist/tokens.css`.

### Motion

`fast` (100ms) is for hover and press, `base` (150ms) for toggles and selection, `slow` (300ms) for things that open, close or resize. All three durations are `0ms` when the user prefers reduced motion, so anything built on them turns itself off. `--cc-motion-ease` is the easing of all of them, and `--cc-motion-blur` (2px) is how much the Checkbox and Radio icons blur as they swap; `0px` gives a plain crossfade. They are not Figma variables; they are defined in `scripts/build-modes.mjs`.

To change them, override them for the whole page, one component or one container:

```css
@media (prefers-reduced-motion: no-preference) {
  :root {
    --cc-motion-fast: 80ms;
    --cc-motion-slow: 400ms;
  }
  cc-accordion {
    --cc-motion-slow: 500ms;
  }
}
```

Keep the media query. Without it, your values also replace the `0ms` for people who prefer reduced motion.

## Modes

Some Figma collections have more than one mode. The default mode of each is what `:root` defines, so a page with no attributes looks the same as before. To switch a mode, set its attribute on `<html>`:

```html
<html data-cc-theme="light" data-cc-brand="blue" data-cc-radius="sharp" data-cc-font="inter">
```

| Attribute | Figma collection | Default (no attribute) | Other values |
|---|---|---|---|
| `data-cc-theme` | Color Tokens | Dark | `light` |
| `data-cc-brand` | Theme Colors | Green | `blue`, `teal`, `purple`, `pink` |
| `data-cc-radius` | Corner Radius | Soft | `sharp`, `round` |
| `data-cc-font` | Typography Style | Kumbh Sans | `geist`, `ibm-plex-sans`, `inter`, `manrope`, `outfit`, `quicksand` |

Values are the Figma mode names in kebab-case. Only collections with more than one mode have an attribute. Set them on `<html>`, not on an inner element: tokens such as `--cc-accent-main` point at others (`--cc-brand-main`) and are resolved where `:root` declares them, so a mode set lower in the page does not reach them.

`--cc-color-scheme` is `dark` or `light`, matching `data-cc-theme`. The components use it so their native controls and scrollbars follow the theme. The page itself is left to you; to include it, add `html { color-scheme: var(--cc-color-scheme); }`.

Only Kumbh Sans is bundled (by `@codechem/components`). `data-cc-font` changes the family name only: if you pick another font, load it yourself, for example from Google Fonts, or the browser falls back to `sans-serif`.

Read the font from `--cc-typeface-font-family`, the canonical token that components use. `--cc-font-family` is its source, the value `data-cc-font` switches.

The Typography collection's Mobile mode is not built yet, so there is no attribute for it.

## Deprecated names

Tokens renamed in Figma keep their old name for one release as an alias of the new one, for example `--cc-accent-dark` → `--cc-accent-low-contrast` and `--cc-typeface-typeface` → `--cc-typeface-font-family`. Each alias is marked `Deprecated` in `dist/tokens.css`. Move to the new names; the aliases go in the next breaking release.

## Links

- [Source](https://github.com/codechem/system/tree/main/packages/tokens)
- [Issues](https://github.com/codechem/system/issues)

## License

MIT
