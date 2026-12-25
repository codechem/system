# Font modes load their typeface from Google Fonts (2026-12-25)

## Goal

Make `data-cc-font` change the text. Before this, picking Geist, IBM Plex Sans, Inter, Manrope, Outfit or Quicksand showed the same as Kumbh Sans: in Storybook's Font menu and in any app.

- **What was missing:** tokens.css switches `--cc-font-family` correctly, but only Kumbh Sans was ever loaded, so the browser fell back to `sans-serif`.
- **Requirements:** ship the fix with the packages, link to Google Fonts instead of bundling the files, and load a family only when it is picked, so apps on the default Kumbh Sans never contact Google.

## Decision

The options were:
- **on demand from the components** (chosen);
- an opt-in `google-fonts.css` in `@codechem/tokens`;
- always loading all six.

On demand keeps the default request-free and makes picking a font just work. A first version that only added the link to Storybook's `preview-head.html` was replaced by this one.

## Change

**New `packages/components/src/shared/load-font-modes.ts`, imported by `load-tokens.ts`** (every component imports that):
- **`fontModes`:** the six modes, each with its family and the token weights (400–800) it has on Google Fonts. Quicksand and IBM Plex Sans stop at 700, and Google rejects a request for a weight a family doesn't have.
- **`loadFontMode(mode)`:** adds `<link rel="stylesheet" data-cc-font="<mode>" href="https://fonts.googleapis.com/css2?family=…&display=swap">` to `<head>`, once.
  - It ignores values that aren't modes, checked with `Object.hasOwn`, so `constructor` and the like can't build a URL.
  - It skips the link if `document.fonts` already has a face for the family, so an app can self-host. Family names are compared case-insensitively, as CSS does, and faces whose status is `error` don't count.
- **On load,** a `MutationObserver` on `<html>` runs it for the current `data-cc-font` and on every change. A global symbol guards it, like the other loaders.

**Other files:**
- **Storybook:** no code change. It imports the components, so its Font menu now works. The Tokens docs page (`apps/storybook/src/docs/Tokens.mdx`) now describes the loading.
- **Docs:**
  - root `README.md`: no Google request unless `data-cc-font` picks another typeface;
  - `packages/components/README.md`: which families, the two Google domains to allow in a CSP, and how to self-host (declare the `@font-face` in a stylesheet that loads before the components);
  - `packages/tokens/README.md`: components 0.2.0 or later load the picked font; with the tokens alone, the app loads it.

## Behaviour change and release

`@codechem/components` now contacts Google when an app sets `data-cc-font` to one of the six. Apps without the attribute are unchanged, and `load-fonts.test.ts` ("not from Google Fonts") still passes. This is a new feature with a new kind of network request, so release it as a **minor: `components-v0.2.0`**. Tokens don't need a release for this; their README update ships with the next one.

## Verification

- **New `load-font-modes.test.ts`, 9 tests:**
  - no link by default, or when `data-cc-font` is set to `kumbh-sans` and removed;
  - the exact URL for Inter;
  - weights capped for Quicksand and IBM Plex Sans;
  - each link added once;
  - unknown values (`comic-sans`, `constructor`, `toString`, `kumbh-sans`, empty, `null`) don't throw and add nothing;
  - a family already on the page is left alone, whatever its case;
  - a family whose own face failed still loads;
  - the list matches every `data-cc-font` mode and family in the tokens sheet.
- **Mutation checks:**
  - removing the observer fails 3 tests;
  - removing the `Object.hasOwn` guard fails the unknown-values test. The first version of that test missed it, because the error was thrown inside the observer, so the test now calls `loadFontMode` directly.
- **The tests never contact Google:** each injected link is marked `disabled` before insertion, and browsers don't fetch disabled stylesheets. An `afterAll` check fails the run if any request to `fonts.googleapis.com` or `fonts.gstatic.com` shows up in resource timing.
- **Components:** 28 files, 694 tests pass. `tsc --noEmit` is clean.
- **Storybook docs tests:** 12/12.
- **Release script tests:** 32/32. `npm run build` passes.
- **Storybook in the browser,** after reverting the `preview-head.html` link:
  - no Google link before a font is picked;
  - picking Quicksand, IBM Plex Sans and Inter adds one link each;
  - all three report loaded, and the text visibly changes;
  - no console errors.

## Review

The `/code-review` skill reviewed the working tree against `origin/main`.

| Finding | Outcome |
|---|---|
| The new exports had no `@internal` tag, so the manifest analyzer could list them as public API | **Fixed:** `/** @internal */` on `fontModes`, `googleFontsUrl` and `loadFontMode`. `custom-elements.json` lists no declarations for the module. |
| The self-host check was case-sensitive and counted faces that failed to load | **Fixed:** the comparison is case-insensitive, and faces with status `error` are ignored. Each has a test, and removing either fix fails it. |
| A self-hosted face added after the components load isn't seen, so Google is still contacted | **Documented:** the components README says to declare the `@font-face` in a stylesheet that loads before the components. Scripts wait for earlier stylesheets, so its faces are present when the check runs. A later face can't stop a request that has already been made. |
| The tests made real requests to Google | **Fixed:** links are marked `disabled` in the tests, and an `afterAll` check fails the run on any Google request. Without the `disabled` trick, the run exits 1, with 5 requests seen. |
| The "no request for Kumbh Sans" test never set the attribute | **Fixed:** it sets `kumbh-sans`, then removes it. |
| `Tokens.mdx` still said the other fonts only show if installed | **Fixed** to match the READMEs. |
| The write-up had no review section | **Fixed:** this section. |
| A head-managing framework (React Helmet, Turbo and the like) that removes the link is never re-added to | **Declined:** re-adding on `<head>` changes could fight a framework that owns `<head>` and loop. Apps whose framework manages `<head>` should put the font link in its config, or self-host. |

After the fixes:
- components: 28 files, 694 tests pass;
- `tsc` is clean, and `npm run build` passes;
- Storybook docs tests 12/12.
