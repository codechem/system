# @codechem/components

Web components for the CodeChem design system, built with [Lit](https://lit.dev). They are standard custom elements, so they work in plain HTML and in any framework.

```html
<cc-text-input label="Project name" required></cc-text-input>
<cc-checkbox checked>Notify the team</cc-checkbox>
<cc-button variant="filled">Save</cc-button>
```

## Install

```sh
npm install @codechem/components
```

This also installs [`@codechem/tokens`](https://www.npmjs.com/package/@codechem/tokens), the design tokens the components are styled with, and `lit`.
The tokens package is a peer dependency: the components use your app's single copy of `@codechem/tokens`. If you install it yourself, use a version the components accept; npm stops with an `ERESOLVE` error otherwise. Yarn 1 and `npm --legacy-peer-deps` don't install peer dependencies, so with them, run `npm install @codechem/tokens` yourself.

## Fonts

The components bundle **Kumbh Sans** for text and **Material Icons Round** for icons. Load both, and the `material-icons-round` icon class, once in your app's entry point:

```js
import '@codechem/components/fonts.css';
```

No `<link>` tags are needed. Components also try to load the fonts themselves, but that fallback can't find the font files when a dev server pre-bundles the package (in the Vite dev server, icons show as words such as "save"), and it doesn't run on pages without a component. The font files are licensed under the SIL Open Font License (Kumbh Sans) and the Apache License 2.0 (Material Icons); the licence texts are in `dist/fonts/`.

## Import

```js
// Every component
import '@codechem/components';

// Or only the ones you use
import '@codechem/components/button.js';
```

Importing a component registers its tag and adds the token stylesheet to the page once. This needs a bundler such as Vite or webpack.

| Import | Tags |
|---|---|
| `@codechem/components/accordion.js` | `<cc-accordion>` |
| `@codechem/components/alert.js` | `<cc-alert>` |
| `@codechem/components/avatar.js` | `<cc-avatar>` |
| `@codechem/components/badge.js` | `<cc-badge>` |
| `@codechem/components/button.js` | `<cc-button>` |
| `@codechem/components/calendar.js` | `<cc-calendar>` |
| `@codechem/components/checkbox.js` | `<cc-checkbox>` |
| `@codechem/components/chip.js` | `<cc-chip>` |
| `@codechem/components/dialog.js` | `<cc-dialog>` |
| `@codechem/components/link.js` | `<cc-link>` |
| `@codechem/components/list-item.js` | `<cc-list-item>` |
| `@codechem/components/navigation-drawer.js` | `<cc-navigation-drawer>` |
| `@codechem/components/number-input-stepper.js` | `<cc-number-input-stepper>` |
| `@codechem/components/pagination.js` | `<cc-pagination>` |
| `@codechem/components/radio.js` | `<cc-radio-group>`, `<cc-radio>` |
| `@codechem/components/search-bar.js` | `<cc-search-bar>` |
| `@codechem/components/switch.js` | `<cc-switch>` |
| `@codechem/components/tab.js` | `<cc-tab>` |
| `@codechem/components/table-header.js` | `<cc-table-header>` |
| `@codechem/components/table.js` | `<cc-table>` |
| `@codechem/components/text-input.js` | `<cc-text-input>` |
| `@codechem/components/textarea.js` | `<cc-textarea>` |
| `@codechem/components/tooltip.js` | `<cc-tooltip>` |

## Upgrading

Below 1.0.0, a new minor version can contain breaking changes; a patch does not.

**From 0.1.2 or earlier to the first release after 0.1.3**

- If your app lists `@codechem/tokens` itself, update both packages in one command, or npm stops with `ERESOLVE`: `npm install @codechem/components@latest @codechem/tokens@latest`.
- The `red` and `gray` brands are gone. Replace `data-cc-brand="red"` or `"gray"` with `green` (the default), `blue`, `teal`, `purple` or `pink`.
- Link and Chip no longer read `--cc-accent-light`. If you override it, override `--cc-accent-high-contrast` instead.
- Pressing Enter in a text field now goes through the form's first submit button and does nothing when that button is disabled.
- Resetting a form now fires `input` and `change` on Checkbox, Switch, Radio group and Calendar when their value changes.
- `cc-tab` now handles the arrow keys, Home and End inside a `role="tablist"` by focusing and clicking another tab. If your app already does this, remove your listener or call `preventDefault()` in it.
- `cc-button` and `cc-radio-group` are now disabled inside `<fieldset disabled>`.
- With `clickable-rows`, the focusable element is a hidden button in the row, no longer the `<tr>`.
- Table cells without `render` now show lists separated by commas and dates in a short local format.

## Icons

Put an icon in a component's icon slot as a Material Icons Round ligature. Keep `aria-hidden` so screen readers don't read the icon's name:

```html
<cc-button>
  <span slot="leading" class="material-icons-round" aria-hidden="true">add</span>
  New project
</cc-button>
```

## Events

Components send standard DOM events, such as `change` and `input`:

```js
document.querySelector('cc-checkbox').addEventListener('change', (event) => {
  console.log(event.target.checked);
});
```

## Frameworks

- **React 19+**: no setup.
- **Vue**: set `isCustomElement: (tag) => tag.startsWith('cc-')` in the Vue compiler options.
- **Angular**: add `CUSTOM_ELEMENTS_SCHEMA` to the `schemas` of the components that use them.

## Theming

All colours, sizes and spacing come from `--cc-*` CSS custom properties. The components load them inside `@layer cc-tokens`, so your own CSS overrides them without `!important`:

```css
:root {
  --cc-accent-main: #7753cd;
}
```

## Editor support

The package ships a [Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) (`custom-elements.json`) and VS Code HTML data. For autocomplete and hover docs on `<cc-*>` tags in VS Code, add this to `.vscode/settings.json`:

```json
{
  "html.customData": ["./node_modules/@codechem/components/vscode.html-custom-data.json"]
}
```

## Links

- [Source and contribution guide](https://github.com/codechem/system)
- [Issues](https://github.com/codechem/system/issues)

## License

MIT
