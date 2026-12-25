# Site colour picker after tokens 1.0.0 (2026-12-25)

## Goal

Make the accent picker on the homepage and the Theming lab recolour every component again. Before this change, only Chip, Link and Switch followed it.

## Cause

- The picker set only the old token names (`--cc-accent-light`, `-main`, `-dark`, `-shade`, `-transparent`) on the stage element.
- Updated components (Button, Checkbox, Radio, Tabs, Navigation drawer) read the new names (`--cc-accent-high-contrast`, `-low-contrast` and so on).
- The new names are worked out once, on `:root`, from `--cc-brand-*`. An element inside the page inherits the finished colour, so setting `--cc-brand-*` on the stage would not work either.

## Colours

Tokens 1.0.0 has five Figma brands. Cyan, red, orange and yellow have full palettes but no Figma brand, so they reuse Green's steps. No Figma or token change is needed.

| Accent | lightest | light | main | dark | darkest | transparent |
|---|---|---|---|---|---|---|
| green, teal, blue (Figma) | 100 | 400 | 600 | 800 | 900 | `-opacity` |
| purple, pink (Figma) | 100 | 300 | 600 | 800 | 900 | `-opacity` |
| orange, yellow | 100 | 400 | 600 | 800 | 900 | `-opacity` |
| red | 100 | 400 | 600 | 800 | 900 | `red-opacity-60` |
| cyan | 100 | 400 | **700** | 800 | 900 | `-opacity` |

- **Cyan:** white button text on cyan-600 is 3.90:1, below WCAG AA's 4.5:1. Cyan-700 gives 5.20:1.
- **Yellow:** passes as is (4.70:1).
- **Every swatch:** white on main is at least 4.52:1. The high-contrast step on the Dark background is at least 5.46:1, and on the Light background at least 5.50:1.
- **Red:** Figma names its transparent colour `red-opacity-60`. Without the override, red would have had no tint on selected chips and outlined buttons.

## Changes

- **`apps/site/src/accents.ts` (new):** the colour list, read by both pages and the picker script.
  - `accentTokens(accent, theme)` returns what the stage sets: the six semantic accent tokens, then `derivedTokens`.
  - `derivedTokens` re-declares, as references to the contrast tokens, what `tokens.css` derives on `:root`: `--cc-border-focus` and the deprecated `accent-light`, `-dark` and `-shade`, which Chip, Link and Switch still read. On the scoped element they follow its own contrast steps.
  - In Light, only the four contrast steps swap, as `tokens.css` does.
- **`brandTokens(accent)`:** what **Copy CSS** shows, for `:root`. That's the six `--cc-brand-*` tokens, from which `tokens.css` derives every accent token in both themes. It also sets `--cc-accent-light: var(--cc-accent-high-contrast)`, because the deprecated alias is a fixed green.
- **`apps/site/src/scripts/site.ts`:** the picker uses these lists. Choosing Green, the default, removes the stage overrides instead of setting green values, so the stage shows the real defaults.
- **Swatches** use each accent's main step (cyan shows 700). The old `palettes` list in `src/site.ts` is removed.
- **Theming page, "Apply it":** a scoped selector needs the accent tokens, not the brand. The example is now generated from `accentTokens` (purple, Dark), with a comment on the deprecated lines. The text explains when to use each, and that in Light only the four contrast lines change.
- **Theming lab note:** the CSS now says it needs `@codechem/tokens` 0.1.0 or later. `--cc-brand-*` and the new accent names first shipped in 0.1.0. On 0.0.x, the brand lines do nothing, and the `--cc-accent-light` line points to a missing token, so links lose their accent colour. Published packages are unaffected: only someone pasting the new snippet into a 0.0.x app would see this.

## Verification

- **Site tests: 9/9 pass** (`npm test -w @codechem/site`). New tests in `apps/site/test/accents.test.mjs`:
  - both pickers offer every accent;
  - the picker sets every `--cc-accent-*` token in `tokens.css` except `accent-contrast`, plus every other token derived from the accent or brand (today `border-focus`), in both themes. This fails if a future token release adds one;
  - Copy CSS overrides every `--cc-brand-*` token;
  - in each theme, every accent maps its tokens to the same brand shades as `tokens.css`;
  - the five Figma brands use the exact steps of their `tokens.css` brand blocks;
  - every palette colour referenced exists in `tokens.css`. This test found the red-opacity name;
  - white on each main step is at least 4.5:1.
- **Browser (dev server)**, on both the Theming lab and the homepage:
  - all 9 swatches change main, high contrast, Chip, Button, Radio, Switch, Checkbox, Tabs and the calendar;
  - the focus ring follows the accent;
  - with `data-cc-theme="light"`, the steps swap;
  - Green leaves only `--cc-radius` on the stage;
  - no console errors.
- **`tsc --noEmit`:** only the existing `node:fs` error in `src/site.ts` (no `@types/node`), unrelated.

- **Mutation checks:**
  - setting purple to Green's steps fails the Figma steps test;
  - breaking the Light swap fails the theme test;
  - both pass again after restoring.

## Left out

- CI still does not run the site tests (`release.yml` runs the script and component tests only).
- The badge in the homepage stage stays green on purpose (`color="green"`).

## Review

A reviewer agent read the diff against `main` and verified it by running code. It ran the tests, recomputed the contrast from `tokens.css`, and drove both pickers in headless Chromium, including Copy CSS pasted onto `:root` in both themes. **Verdict: ready to merge with fixes.** It found no critical issues.

| Severity | Finding | Fix |
|---|---|---|
| Important | The scoped "Apply it" example hard-coded Dark steps in `border-focus` and the three deprecated names. Following the "swap the contrast steps" text in Light gave a light focus ring and light Link/Chip/Switch colours on a light page. | `derivedTokens` now writes them as `var(--cc-accent-*)` references, so only the four contrast lines change by theme. A comment marks the deprecated lines. Checked in the browser: in Light, the focus ring and `accent-light` resolve to purple-800 on the stage. |
| Minor | The Light test compared `accentTokens` with itself. | It now reads each theme's brand-to-accent mapping from `tokens.css`. |
| Minor | Nothing checked the Figma steps. | A test compares the five Figma brands with their `tokens.css` blocks. |
| Minor | The example teaches deprecated tokens without saying why. | Added a comment in the example. `accent-shade` stays, because the alias exists in tokens 1.0.0. |
| Minor | No check for other tokens derived from the accent. | The coverage test now includes every token whose value is `var(--cc-accent-…)` or `var(--cc-brand-…)`. |

**Declined to judge:**
- the stage keeping its shades if the theme changes after a pick (the site has no theme switch);
- the radius slider only setting `--cc-radius`;
- the empty `:root {}` copy text;
- the green badge;
- CI not running the site tests;
- visual quality.

The first four predate this change or are intentional. The last two are listed above or are outside the review's scope.

After the fixes: site tests 9/9 pass, and `tsc` shows only the old `node:fs` error.

## Follow-up: Dark/Light switch for the scoped example

The "Apply it" example told Light users to swap the contrast lines by hand. It now has a **Dark | Light** tab switch, chosen over one combined snippet. Each tab shows the full rule for that theme, and the copy button copies the one shown. Copy CSS in the lab needs no switch: its `:root` brand rule works in both themes.

- **`src/components/Code.astro`:** an optional `tabs` prop (label → snippet) renders the same `cc-tab` head as the homepage framework snippet. Without `tabs`, it renders as before.
- **`src/scripts/site.ts`:** the tab handler now works for any `.code-head` tablist and shows the `pre[data-tab]` that matches. The homepage framework tabs use it too (`data-framework` → `data-tab`, and the `framework-tabs` id is gone).
- **The `.snippets` grid styles** moved from `index.astro` to `global.css`, so both tabbed blocks keep one height when switching.
- **Theming page:** both rules come from `accentTokens(purple, theme)`.

**Verification:**
- Site tests 10/10 pass. A new test checks that the built page has Dark and Light tabs, and that each snippet has every token with that theme's value.
- **Browser:**
  - Light shows purple-900/800/300/100 for the four contrast tokens;
  - copy follows the selected tab;
  - the height stays the same;
  - the homepage framework tabs still switch the snippet and copy text without changing height;
  - no console errors.

## Follow-up: Light preview in the Theming lab

The lab preview can now switch between Dark and Light, not just the CSS example.

- **Why not set `data-cc-theme` on the preview:** tokens.css only applies Light on `:root[data-cc-theme='light']`, and putting it on `<html>` would also switch the site's own colours.
- **`src/site.ts` → `lightPreview`:** built from the installed tokens.css when the site builds. It contains:
  - every `:root` token whose value uses `var()`, re-declared so it resolves on the preview (e.g. `--cc-accent-dark: var(--cc-accent-low-contrast)`);
  - then all 122 Light overrides.

  The build fails if either block is missing.
- **`theming.astro`:** emits the rule as `[data-preview-theme='light'] { … }` and adds a **Theme** control (Dark | Light) to the lab.
  - It's a two-button radio group in the panel's own style. `cc-radio-group` was not used, because its labels use the Dark theme's white text and the panel is light.
  - The intro text mentions the preview.
- **`src/scripts/site.ts`:**
  - each lab keeps a theme. The Theming lab uses its control; the homepage still reads `<html data-cc-theme>`;
  - the picker sets the accent tokens for that theme, and the preview gets `data-preview-theme="light"`;
  - the control and the example's Dark/Light tabs stay in sync, so switching either one switches both;
  - Reset leaves the theme alone, because it's a preview setting and not part of the copied CSS;
  - the swatches' arrow-key code is shared with the new control (`arrowKeys`, `check`).

**Verification:**
- Site tests 11/11 pass. A new test checks the control markup, and that the built rule has every Light override and every `var()` token from `:root` with the same values as tokens.css.
- **Browser, fidelity:** for Green, Purple and Cyan, I compared the colours of all 243 elements in the preview, including shadow DOM, with the whole page in real Light (`<html data-cc-theme="light">`). **0 differences.** 232 of them differ from Dark.
- **Browser, behaviour:**
  - the control and the snippet tabs sync both ways;
  - arrow keys move the choice and focus, with one tab stop;
  - Reset keeps the theme;
  - the homepage swatches and their keyboard still work, and the homepage has no control;
  - no console errors.
- `tsc`: only the old `node:fs` error.

## Review 2 (whole PR) and fixes

The `/code-review` skill reviewed `origin/main...fix/site-colour-picker`. It found no bugs in the new code: one important finding and four minor ones.

**Important, not fixed here:**
- **The finding:** with the default Green in the Light preview, selected Chip outlines and Link text are the pale `#4ad99b`. The other colours give the dark shade.
- **Why:** `--cc-accent-light` is a deprecated alias frozen at that colour, with no Light value in tokens 1.0.0. `cc-link` and `cc-chip` still read it. So a real Light app with the default brand has **1.46:1** link text (9.08:1 in Dark).
- **The preview is right:** it shows what consumers get. The picker only overrides the alias for the other colours.
- **The fix belongs in the packages**, in a separate PR: either point the alias at `--cc-accent-high-contrast` in tokens, or move Link and Chip to the new accent tokens.

**Minor, fixed:**

| Finding | Fix |
|---|---|
| The Theming lab always started in Dark, ignoring `<html data-cc-theme>` | Both labs start from `<html data-cc-theme>` (default Dark), and the snippet tab is synced on load |
| The lab found the snippet tabs by `aria-label="Theme"` and the visible tab text | `Code` takes `tabsId` (rendered as `data-tabs`). The lab uses `[data-tabs="theme"]` and matches each `cc-tab`'s `data-tab` value. Values that aren't a theme are ignored |
| Tabs and snippets were matched by visible text | `tabs` is now a list of `{ value, label, code }`. Each `cc-tab` and its `pre` carry `data-tab={value}`, and `tab-select` sends that value (falling back to the text for tabs without one, like the homepage demo tabs). The handler ignores a value with no matching snippet instead of hiding them all. The homepage framework tabs got `data-tab` too |
| `tabs={{}}` rendered an empty head, and copy copied "undefined" | `Code` checks `tabs.length` and falls back to the plain block |

**After the fixes:**
- site tests 11/11 pass;
- `tsc` shows only the old `node:fs` error.

**Checked in the browser:**
- the control and the snippet tabs sync both ways;
- copy follows the selected tab;
- a made-up tab value changes nothing;
- the homepage framework tabs switch their snippet and copy text, and the homepage demo tabs still select;
- no console errors.

A page starting in Light wasn't checked in the browser: the site never sets `data-cc-theme`.
