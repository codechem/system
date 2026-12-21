# Fonts entry (`@codechem/components/fonts.css`)

## Goal

Fix findings 1 and 6 of `cc-system-research.md`:

- **Finding 1:** in the Vite dev server, the bundled fonts fail to load and icons render as words ("save", "delete").
- **Finding 6:** the fonts load only after some component has been imported.

## Requirements

- Icons and Kumbh Sans work in the Vite dev server for an app that installs the package from npm, without `optimizeDeps.exclude`.
- Fonts and the `.material-icons-round` class can be loaded without importing a component.
- Apps without a bundler, and production builds, keep working, with each font file downloaded once.

## Cause

`shared/load-fonts.ts` builds the font URLs with `new URL('../fonts/…', import.meta.url)`. In development, Vite pre-bundles dependencies into `node_modules/.vite/deps/`, so `import.meta.url` moves and `../fonts/` points to a folder that doesn't exist. The request fails (the reviewer saw a 404 in Vite 8.4.1; my first run got an HTML response the browser couldn't decode as a font), and both faces end in the `error` state. Production builds are fine: Vite rewrites `new URL(…, import.meta.url)` and copies the files.

Reproduced before the fix in a scratch Vite 8 app that installed the packed tarballs. Both faces showed `error`, and the `delete` icon rendered 57px wide instead of 24px.

## Steps taken

1. **Added `src/fonts/fonts.css`**, which `copy-fonts.mjs` copies to `dist/fonts/fonts.css`, next to the `.woff2` files. It holds:
   - the two `@font-face` rules, with relative `url('./….woff2')`;
   - the global `.material-icons-round` class.

   Bundlers resolve `url()` in imported CSS from the CSS file's real location, which pre-bundling doesn't move.
2. **Exported it** as `"./fonts.css"` in `packages/components/package.json`.
3. **Changed the JavaScript loader** to the `FontFace` API, through a new internal `registerFont()`:
   - **It skips a family that is already registered**, for example by `fonts.css`. This avoids a second download.
   - **It removes its own face when the file fails to load** (`face.loaded` rejects). This is needed because faces added from script take precedence over CSS `@font-face` rules with the same descriptors. Without the removal, the broken JS face would hide the working `fonts.css` face (proven by a test, see Verification).
   - Loading stays lazy: a face downloads only when text uses it.
   - The loader still exists for apps without a bundler, where its URLs are correct. It still adds the `.material-icons-round` class.
4. **Docs:** the README, Storybook's Getting started page and the Icons page now tell apps to `import '@codechem/components/fonts.css'` once at the entry point, and explain why.
5. **Storybook dogfoods it.** `apps/storybook/.storybook/preview.ts` imports `fonts.css` before the components, like an app should. Tokens and Framework integration docs mention the import too. The package README (`packages/components/README.md`, the npm page) was updated after the review.

   Checked with `build-storybook`: one hashed copy of each font is emitted, and the Icons docs page renders 24px glyphs with a single face per family (the JS loader skips).

## Verification

- **Tests:** `fonts-css.test.ts` and `load-fonts-fallback.test.ts` add 7 tests.
  - The fonts load from `fonts.css` alone (`cc-button` is not defined).
  - The `.material-icons-round` class renders glyphs.
  - The JS loader doesn't register a second face.
  - A failing face is removed.
  - A broken JS face plus `fonts.css` still renders a 24px icon.
  - An already registered family is skipped.
- **Mutation checks:** without the removal on failure, 2 tests fail, including the `fonts.css` takeover test. Without the skip, 2 tests fail.
- **`tsc --noEmit`** passes; **`npm run test:coverage`** passes (25 files, 521 tests, thresholds met); **`npm run build`** passes. `npm pack` includes `dist/fonts/fonts.css`.
- **Real app** (Vite 8, packed tarballs, three pages, checked in headless Chromium):

| Setup | Vite dev | `vite build` + `vite preview` |
|---|---|---|
| Component import only | Icons still words (JS loader can't find the files) | Works |
| Component + `fonts.css` (imported after the component) | Works; fonts served from `dist/fonts/` | Works; each font downloaded once |
| `fonts.css` only, no component | Works | Works |

## Left out

- **Without `fonts.css`, Vite dev still shows words.** The JS loader can't know where the files went after pre-bundling. Apps must import `fonts.css`, or keep `optimizeDeps.exclude`. Inlining the fonts as data URLs would remove the need, but it would add about 220 kB to the JavaScript and lose separate caching.
- **The public site** (`apps/site`) is not changed. It pins the published `0.0.7`, which has no `fonts.css`, so importing it there would fail the build, and telling users to import it would send them to a file that isn't on npm yet. After the components release ships `fonts.css` and `bump-site.yml` moves the site to it, a follow-up PR should:
  - `src/pages/getting-started.astro`: replace "Fonts are included … nothing to load" with the `fonts.css` import step;
  - `src/pages/index.astro`: add `import '@codechem/components/fonts.css'` to the HTML and React snippets;
  - `src/scripts/site.ts`: import `fonts.css` before `@codechem/components`;
  - `src/layouts/Base.astro`: remove the three Google Fonts lines. The bundled Kumbh Sans has the `YOPQ` axis the Google request asked for (checked: text width changes with `'YOPQ' 40`), so nothing should look different.
- **webpack, Next.js and plain esbuild** were not tried. They resolve `url()` in imported CSS, but esbuild needs a `file` loader for `.woff2`.
- **No release made.** Shipping this needs a `components-vX.Y.Z` tag after merge.
- **The skip matches on family name only.** If a page already has a face with the same name (for example a Google Fonts `<link>` for Kumbh Sans), the bundled face isn't added. It is the same font, so this is accepted.
- **One wasted request per font in Vite dev** when `fonts.css` is imported after a component: the JS face is tried first, fails and is removed, then the CSS face loads. Importing `fonts.css` first avoids it.

## Review

A reviewer agent checked the change in a scratch copy. **Verdict: ready with fixes.**

**Confirmed by running code:**
- The tests pass, 10 runs in a row.
- Mutations fail the tests: a no-op `delete` fails 2, and removing the skip fails 2.
- The build and `npm pack` include `fonts.css`, the export resolves, and `registerFont` stays out of `custom-elements.json`.
- The loader doesn't throw in Node without `document`.
- In a Vite 8.4.1 app, dev and build work in five setups, including `fonts.css` before or after the component and `fonts.css` loaded late. Each font downloads once in the build.

| Severity | Finding | Fix or reason left |
|---|---|---|
| Important | `packages/components/README.md` (the npm page) still said the fonts need no setup | Fixed: added the `fonts.css` step and the Vite dev caveat |
| Minor | The "already registered" test passed only after the previous test | Fixed: it registers its own family first; it passes on its own |
| Minor | The skip matches on family name only | Accepted, see Left out |
| Minor | The Cause said Vite serves an HTML fallback; the reviewer saw a 404, plus one wasted request per font | Fixed wording; the wasted request is noted in Left out |
| Minor | The site's getting-started page would deploy unchanged after an auto patch bump | Left out: noted to update it with the release |

**Not verified:** webpack, Next.js, esbuild, and browsers other than Chromium.

**After the fixes:** the test runs on its own; `tsc` passes; `npm run test:coverage` passes (25 files, 521 tests); `npm run build` passes.
