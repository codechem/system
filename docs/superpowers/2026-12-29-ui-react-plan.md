# `@codechem/ui-react`: plan for a React component package

**Status:** decisions taken (2026-12-29), open for a second opinion. Each decision lists the alternatives that were considered, so reviewers can argue for a better one.
**Date:** 2026-12-29

## 1. Summary

Add a third published package to the CodeChem design system repo: **`@codechem/ui-react`**, React components built on **[Base UI](https://base-ui.com)** (`@base-ui/react`). It mirrors the same Figma file and uses the same `--cc-*` tokens (`@codechem/tokens`) as the existing Lit web components (`@codechem/components`).

The two component packages sit side by side: Lit for any framework, React for React apps. Components are added one at a time from Figma with a new Claude Code skill, adapted from the existing `create-cc-component` skill.

## 2. Context

- **The repo today:**
  - an npm workspaces monorepo;
  - `@codechem/tokens`: Figma Variables → CSS custom properties;
  - `@codechem/components`: Lit `<cc-*>` elements;
  - a web-components Storybook;
  - the Astro public site.

  Releases are tag-driven (`tokens-vX.Y.Z`, `components-vX.Y.Z`).
- **The first consumer** is a Vite + React app on React 19 (19.3.1). It doesn't use Tailwind. It styles with its own CSS files and CSS Modules, and is moving towards CSS Modules wherever it makes sense. A Next.js app may follow later.
- **The Lit components stay.** The React package doesn't replace them.

## 3. Goals, non-goals, anti-goals

**Goals**
- React components that look like Figma and the Lit components, using the same tokens.
- Accessible behaviour (keyboard, focus, ARIA) from Base UI rather than written by hand.
- Works in a Vite app now and in Next.js (App Router, server rendering) later, without changes.
- Plain to use: install, import two stylesheets, use components.
- A repeatable, reviewed way to add each component from Figma (a skill plus a standard prompt).

**Non-goals**
- Matching the Lit components' APIs one-to-one. Same design, React conventions.
- Wrapping the Lit components for React.
- Replacing or deprecating `@codechem/components`.
- Supporting React 18 or older (section 5.4).

**Anti-goals** (these would mean failure even if the code works)
- Apps needing a special build setup (Tailwind, plugins, CSS-in-JS runtimes) just to use the package.
- Apps needing `!important` to override a style.
- React components drifting visually from Figma or from the Lit components.
- Hard-coded colours or sizes instead of tokens.

## 4. Constraints

- React 19 is the minimum (section 5.4).
- Must not touch `window`/`document` at import time, so that server rendering works.
- `@codechem/tokens` is the only source of design values.
- Independent versioning and release, like the existing packages.
- English only in code and samples; "John Doe" for sample names (repo convention).

## 5. Decisions and alternatives

Each decision gives the choice, why, the alternatives, and when to revisit it.

### 5.1 A separate React package on Base UI

**Choice:** a new package with React components built on `@base-ui/react` (v1.x, MIT, supports React 17–19).

**Why:**
- Base UI gives tested accessibility and behaviour: focus management, keyboard support, ARIA, popups, form fields. It ships no styles of its own.
- It exposes component state as data attributes (`data-disabled`, `data-checked`, `data-pressed` and others), which plain CSS can target.

**Alternatives:**

| Alternative | For | Against |
|---|---|---|
| **Use the Lit components from React** (React 19 supports custom elements; or `@lit/react` wrappers) | No second implementation; one source of truth | Shadow DOM components render poorly on the server (Next.js); form integration and event typing feel foreign in React; styling through `::part` is limited |
| **Radix UI primitives** | Mature, widely used | Base UI is the successor from the same people (Radix, MUI, Floating UI), and is where new work happens |
| **React Aria (Adobe)** | Excellent accessibility and internationalisation | Heavier, hook-based API; more code per component |
| **Headless, written by hand** | No dependency | We'd re-implement focus traps, popups and keyboard patterns, and own their bugs |

**Revisit if** Base UI lacks a component we need (likely the Calendar; section 9) or its API churns.

### 5.2 Component API: simple components

**Choice:** one React component per Figma component, configured with props, close to the Lit API:

```tsx
<Checkbox label="Remember me" checked={on} onCheckedChange={setOn} />
<Button variant="outlined" size="small" leadingIcon="add">Add</Button>
```

For complex components whose layouts vary (Dialog, Tabs, Menu, Table), also expose sub-parts, e.g. `<Dialog.Title>`, decided per component.

**Why:**
- Everyday use stays short and close to Figma.
- Apps can't easily build combinations that Figma never designed.
- It matches how the Lit components are used.

**Alternatives:**

| Alternative | For | Against |
|---|---|---|
| **Styled parts** (re-export Base UI's parts, styled: `<Checkbox.Root><Checkbox.Indicator/></Checkbox.Root>`) | Maximum flexibility; thin wrappers | More code in every app; apps can assemble layouts Figma doesn't have; harder to keep consistent |
| **Both for every component** (a simple component built from exported styled parts) | Flexibility when needed | Two APIs to document, test and keep in sync for every component |

**Revisit if** apps keep needing layouts that the simple components don't allow.

### 5.3 Styling: plain CSS with `cc-` classes in a cascade layer

**Choice:**
- Each component has a plain CSS file using `--cc-*` tokens only. All rules sit inside `@layer cc-components`.
- Classes are prefixed `cc-` (`.cc-button`). Variants use data attributes (`[data-variant='outlined']`), and states use Base UI's data attributes.
- The package ships an all-in-one `styles.css` and a CSS file per component.

```css
@layer cc-components {
  .cc-button { background: var(--cc-accent-main); border-radius: var(--cc-radius); }
  .cc-button[data-variant='outlined'] { background: transparent; }
  .cc-button[data-disabled] { opacity: 0.4; cursor: not-allowed; }
}
```

**Why:**
- **Nothing to set up in the app,** in Vite and Next.js alike.
- **Overrides never need `!important`:** an app's unlayered CSS always beats layered CSS. This is the same mechanism the tokens already use (`@layer cc-tokens`).
- **Readable class names** in DevTools.
- **The simplest library build.**

Caveat: an app that uses layers itself (for example Tailwind v4) should import our CSS before its own, so its layers win. The first app doesn't use Tailwind or layers.

**How a CSS Modules app styles our components** (the first app's direction):

```tsx
import styles from './Toolbar.module.css';
<Button className={styles.save}>Save</Button>
```
```css
/* Toolbar.module.css: unlayered, so it beats @layer cc-components with no !important */
.save { min-width: 8rem; }
.save :global(.cc-button__icon) { color: var(--cc-status-success-main); }
```

- `className` is merged onto the component's root, so module classes apply directly.
- Stable `cc-` class names let a module reach inner parts with `:global(...)`. With CSS Modules inside *our* package, the inner class names would be hashed and impossible to target from the app. That's a further reason for this choice over the CSS Modules alternative below.
- The app's own convention (CSS Modules) and the library's (plain layered CSS) don't conflict. The library is styled once, and apps adjust it with their own modules.

**Alternatives:**

| Alternative | For | Against |
|---|---|---|
| **CSS Modules** | Scoped class names, no clashes | Hashed class names are hard for apps to override; the build must extract the CSS and keep `"use client"` |
| **Tailwind** | Base UI's docs use it heavily | Forces Tailwind v4 on every app, configured to scan our package; tokens duplicated into the Tailwind theme |
| **vanilla-extract** (styles in TypeScript, compiled to CSS) | Type-checked, scoped | Heaviest build setup; new to the team |
| **Runtime CSS-in-JS** (styled-components, Emotion) | Familiar to some | Problematic with React Server Components and server rendering; runtime cost |

**Revisit if** class-name clashes become a real problem (then CSS Modules).

### 5.4 React 19 is the minimum version

**Choice:** `peerDependencies: { "react": "^19.0.0", "react-dom": "^19.0.0" }`.

**Why 19 and not 18:**
1. **The first app is on React 19** (19.3.1). Nobody needs 18 today.
2. **`ref` is a normal prop in React 19.** Components don't need `forwardRef`, which keeps every component and its types simpler. Supporting 18 means `forwardRef` in every component.
3. **One React version to test.** Supporting 18 too means a second CI run of the whole suite, and bugs that only show up in one version.
4. **React 19 form features:** `<form action>`, `useActionState` and `useFormStatus` work with native form fields, and our form components should work with them.
5. **React 19 has been stable since December 2024,** and React 18 gets no new features. A new package shouldn't start on the older version.
6. **Base UI supports 17–19,** so this is our choice, not a dependency constraint. It can be widened later if a React 18 app really needs it. Narrowing later would be a breaking change.

**Alternative:** `^18 || ^19`. That adds reach to older apps, at the cost of `forwardRef` everywhere and a doubled test matrix.

### 5.5 Rules that keep Next.js working later

These rules apply from the first component. Retrofitting them later costs much more.
1. **`"use client"`** at the top of every component module, kept in the published output. Vite apps ignore it.
2. **No `window`/`document` access when a module loads.** Only inside effects and event handlers.
3. **Tokens, fonts and component styles are CSS files** the app imports. No stylesheet injection by JavaScript, which is what the Lit package does today. The one exception is the optional Google Fonts link for a non-default `data-cc-font` (section 5.6), which is added on the client after mount, never at import.
4. **ES modules with `.d.ts` types**, and React as a peer dependency.

To prove it, add a minimal Next.js test app later (section 9, Phase 4).

### 5.6 Tokens, fonts and icons

**Choice:**
- `@codechem/tokens` is a **peer dependency**. The app imports `@codechem/tokens/tokens.css` once.
- `@codechem/ui-react/fonts.css` ships **Kumbh Sans** and **Material Icons Round**. The font files are copied at build time from the same sources the Lit package uses, with their licence files.
- **Icons are an icon name string** for the Material Icons Round font, as in the Lit package: `leadingIcon="add"`. The component renders `<span className="material-icons-round" aria-hidden="true">add</span>` itself. Icon props are typed `string`.

```tsx
// app entry
import '@codechem/tokens/tokens.css';
import '@codechem/ui-react/fonts.css';
import '@codechem/ui-react/styles.css';
```

**Alternatives:**

| Alternative | For | Against |
|---|---|---|
| Inject tokens and fonts from JavaScript (like the Lit package) | No CSS imports needed | Not safe for server rendering; flashes unstyled content |
| Depend on `@codechem/components` for the fonts | No duplicated font files | Pulls Lit into React apps |
| Move the fonts into `@codechem/tokens` and share them | One copy for both packages | Changes an existing package and its release; possible later |

**The other `data-cc-font` typefaces (Geist, IBM Plex Sans, Inter, Manrope, Outfit, Quicksand) load from Google Fonts on demand, like the Lit package.**
- Apps on the default Kumbh Sans never contact Google. When `data-cc-font` on `<html>` picks one of the six, a single `<link rel="stylesheet">` to `fonts.googleapis.com` is added for that family, with only the weights it has. A family the page already has (self-hosted) is left alone.
- The React package has its own copy of the logic (no shared code with Lit, section 11). It starts from an effect the first time any component mounts, so nothing touches `document` at import or during server rendering. Like the Lit version, it needs at least one component on the page.
- Apps with a Content Security Policy must allow `fonts.googleapis.com` and `fonts.gstatic.com`, which the README states.
- *Status of the Lit version:* it is on the `feat/font-modes-google-fonts` branch and not in `main` yet. The React copy follows the same behaviour and tests, whether or not that branch has merged by then.

### 5.7 Tests

**Choice:**
- Vitest browser mode in headless Chromium, the same as the Lit package, with `vitest-browser-react`.
- Colours are compared with token values through probe elements, never hard-coded RGB values.
- Sizes are checked against Figma's pixel values.
- Accessibility is checked with role and name queries.
- Behaviour covers keyboard, mouse, disabled, forms, and controlled and uncontrolled use.

**Alternative:** jsdom with React Testing Library. It's faster, but has no real layout or CSS, so token, size and focus checks are impossible.

### 5.8 Storybook

**Choice:** a new `apps/storybook-react` (`@storybook/react-vite`, the same Storybook version as the existing one), as a **separate Storybook, not linked** to the existing one, **deployed as its own Dokploy app**. Each Storybook's Getting started page links to the other. The site is unchanged (section 11).

**Why not composition (linking them):** composition (`refs`) doesn't remove anything to run. It is still two Storybook builds and two deployments; it only adds a link so one sidebar shows both. In exchange it needs a `refs` entry, a stable deployed URL with CORS allowed, both Storybooks running locally, and a broken entry in the Lit Storybook whenever the React one is down or moves. Separate Storybooks need no wiring and can't break each other. Composition can be added later in a few lines if people want one entry point, and removed as easily, so nothing is lost by starting without it.

Its deployment (a new Dokploy app, webhook secret, URL and DNS) is an infrastructure task, done outside the repo by whoever manages Dokploy. The repo side is a `deploy-storybook-react.yml` workflow like the existing `deploy-storybook.yml`.

**Why not one Storybook:** a Storybook instance runs one framework (renderer). The existing one is `web-components-vite`, and React stories need the React renderer.

**Alternatives:**

| Alternative | For | Against |
|---|---|---|
| One React Storybook rendering both Lit (as custom elements) and React | One app to deploy | Every Lit story rewritten in JSX; the Lit docs pages (from the custom elements manifest) stop working |
| Mount React by hand inside web-components stories | One app | A hack; React props get no controls or docs |
| Two Storybooks linked with composition (`refs`) | One URL; both component trees in one sidebar | Still two builds and deployments; needs a stable URL, CORS and both running locally; the Lit Storybook shows a broken entry if the React one is down. Can be added later |

### 5.9 Build

**Choice:**
- A Vite library build in ES module output, with one output file per source module (`preserveModules`) so `"use client"` and tree-shaking survive.
- TypeScript emits the `.d.ts` files.
- A small script copies the CSS and font files.
- Package `exports` per component (`@codechem/ui-react/button`) plus the index.

**Alternatives:**
- **tsup or tsdown:** quicker to set up, but handle `"use client"` less reliably.
- **`tsc` only plus copying CSS:** the simplest, with no bundling, but no CSS processing.

### 5.10 Releases

**Choice:**
- A tag `ui-react-vX.Y.Z` publishes the package, with provenance, through the existing release workflow.
- The tokens peer range is pinned at release, like the components.
- The first version is **0.1.0**. Below 1.0, a breaking change bumps the minor.
- The site doesn't use the package (section 11), so `bump-site.yml` needs no change: it triggers only on `tokens-v*` and `components-v*` tags.

**Repo changes:**
- the tag patterns in `release.yml`;
- `scripts/release-target.mjs` and `scripts/release-notes.mjs`, which recognise package names;
- a tokens pin step for ui-react (generalise `pin-tokens.mjs`);
- the root `build`, `test` and `test:coverage` scripts.

**First publish (manual bootstrap):** the release workflow publishes with provenance through npm trusted publishing (OIDC), with no npm token. As far as we know, a trusted publisher can only be configured on a package that already exists on npm. So someone with publish rights on the `@codechem` scope does a one-off manual first publish of `@codechem/ui-react` (for example `0.0.0`), then adds the GitHub workflow as its trusted publisher. After that, tags publish as usual. *To confirm against npm's current docs during Phase 1.*

**Alternative:** Changesets for versioning. A bigger process change for all packages.

### 5.11 Tracking and the skill

**Choice:**
- A new `react-component-library-plan.md` with its own Figma inventory table, using the same columns as `web-component-library-plan.md`.
- A new skill, `create-cc-react-component`, that builds one component from a Figma link and updates that table.

The existing Lit skill also gets a separate small fix for outdated details. It refers to deprecated tokens (`--cc-typeface-typeface`, `Accent/light`) and to `mise` instead of nvm.

## 6. Package layout

```
packages/ui-react/
  package.json            # @codechem/ui-react; peer: react ^19, react-dom ^19, @codechem/tokens
  vite.config.ts          # library build, preserveModules
  vitest.config.ts        # browser mode, Chromium
  scripts/copy-assets.mjs # fonts + licences, CSS bundle
  src/
    index.ts              # export { Button } from './button/Button.js'; ...
    styles.css            # @import of every component CSS, inside @layer cc-components
    fonts.css             # @font-face for Kumbh Sans and Material Icons Round, icon class
    shared/               # small helpers (className merge, icon rendering)
    button/
      Button.tsx
      button.css
      Button.test.tsx
      Button.stories.tsx  # picked up by apps/storybook-react
apps/storybook-react/     # @storybook/react-vite, separate from apps/storybook
```

## 7. Component conventions (what the skill enforces)

- **Files:** `src/<name>/<Name>.tsx`, `<name>.css`, `<Name>.test.tsx`, `<Name>.stories.tsx`. Named export `<Name>`, plus a `<Name>Props` type.
- **First line:** `'use client';`.
- **Props and naming:** the same mapping as the Lit skill.
  - Figma "Style" → `variant`, "Size" → `size`, values in kebab-case. When "Variant" means a kind, it becomes `type`.
  - The default size is `medium`.
  - A Figma boolean that is on by default becomes an off switch (`hideIcon`).
  - In TypeScript, use unions of string literals, never `any`.
- **State props:** follow Base UI's naming, controlled and uncontrolled: `checked`/`defaultChecked`/`onCheckedChange`, `value`/`defaultValue`/`onValueChange`, `open`/`defaultOpen`/`onOpenChange`. The callbacks have Base UI's signature (the new value first, then Base UI's event details). Native events such as `onClick`, `onFocus` and `onBlur` keep their React names.
- **Icons:** icon props take a Material Icons Round name string (`leadingIcon="add"`), rendered by the component as an `aria-hidden` span.
- **Passthrough:**
  - `className` is merged onto the root;
  - `ref` is a normal prop (React 19);
  - other native props are spread onto the native element where it makes sense.
- **Styling:**
  - the root has `className="cc-<name>"` and `data-variant`/`data-size` attributes;
  - states come from Base UI's data attributes;
  - every value is a `--cc-*` token. Raw numbers only where no token exists (opacity 0.4/0.7, stroke widths);
  - everything sits inside `@layer cc-components`.
- **Shared states**, the same as the Lit package:
  - pressed: `:active` at opacity 0.7;
  - disabled: opacity 0.4 with `not-allowed`;
  - focus: `:focus-visible` with a 2px `--cc-border-focus` outline.
- **Text:** `font-family: var(--cc-typeface-font-family)` (the canonical token).
- **Accessibility:**
  - use Base UI parts for behaviour, and native elements where Base UI uses them;
  - icon spans are `aria-hidden`;
  - every interactive component has an accessible name;
  - icon ligature text never leaks into names.
- **Stories:** a few named stories plus `AllVariants`, a grid laid out like the Figma frame.
- **Tests:** see section 5.7. Each test must fail if the behaviour breaks.
- **Registration:** export from `src/index.ts`, add a `package.json` `exports` entry and an `@import` in `styles.css`, and update the package README.

## 8. The skill: `create-cc-react-component`

Adapted from `.claude/skills/create-cc-component`. What carries over and what is rewritten:

| Step in the Lit skill | In the React skill |
|---|---|
| 1. Read the design (Figma session, find the component set, inspect variants and bound variables, screenshot, designer questions) | **Reused**, including `figma-inspect.md`. It reads the React plan instead of the Lit plan |
| 2. House conventions (Lit, Shadow DOM, `:host`, slots, form-associated elements) | **Rewritten** to section 7. Reference components become the first React ones (Button after the pilot) |
| 3. Stories (lit-html) | **Rewritten** for React stories (CSF 3, JSX) |
| 4. Tests (Lit render helper) | **Rewritten** for `vitest-browser-react`. The token-probe and accessibility rules are kept |
| 5. Register (`index.ts`, `exports`, README) | **Adapted:** adds the `styles.css` `@import` |
| 6. Verify (tsc, vitest, build, Storybook visual check) | **Adapted** to the ui-react workspace and the React Storybook |
| 7. Superpowers write-up | **Reused** |
| 8. Mandatory code review and fixes | **Reused** |
| 9. Update the plan | **Reused**, pointed at `react-component-library-plan.md` |
| 10. Report | **Reused** |

It also checks Base UI first: whether Base UI has a matching component, which parts to use, and which data attributes it exposes. It notes components Base UI doesn't cover.

## 9. Phases

0. **Review this plan** with the team (section 11 lists the decisions).
1. **Scaffold the package:**
   - `packages/ui-react` with the build, tests, `fonts.css`, an empty `styles.css`, and README;
   - the root scripts;
   - the release plumbing, the manual first publish and trusted-publisher setup (section 5.10), then a prerelease tag (for example `ui-react-v0.1.0-next.0`, published under the `next` dist-tag) to prove the workflow;
   - `apps/storybook-react`, a separate Storybook (section 5.8), and its deployment workflow. The Dokploy app itself is set up outside the repo; until then, it runs locally.
2. **Write the skill and the standard prompt** (section 10).
3. **Pilot: Button.** Built with the skill. It settles the remaining conventions (className merging, test helpers), which are written back into the skill. Release 0.1.0.
4. **Waves, in the same order as the Lit package.** Confirmed: the first app needs the simple components (Button, Link, Badge and so on) early, and the goal is to build fast, so no reordering. One component per run of the skill, each with its own write-up and review:
   - **A:** Link, Badge, Avatar, Chip, Alert
   - **B:** Accordion, Dialog, Tooltip, List item
   - **C:** Text input, Text area, Checkbox, Radio (and group), Switch, Number input stepper, Search bar
   - **D:** Tab (and tab list), Pagination, Navigation drawer, Table header, Table
   - **E:** Calendar. Check Base UI's coverage first; a date library (`date-fns` is an optional Base UI peer) may be needed.

   Add a minimal Next.js test app once the first form components exist, to prove section 5.5.
5. **Ongoing:** when Figma changes, update both packages. The Figma inventory tables track each package's status separately.

## 10. Standard prompt for a new component

```
/create-cc-react-component <figma-url>

Component: <Name, as in Figma>
Base UI: <part to use, or "check">
Notes: <decisions, scope limits, or "none">
```

Example:

```
/create-cc-react-component https://www.figma.com/design/v85quD774pp0PKYMRdMVb7/...?node-id=472-2135

Component: Chip (Filter Chip and Input Chip)
Base UI: Toggle for filter chips; check for input chips
Notes: same scope as <cc-chip>; no dragged state
```

The skill does the rest. It never commits; the developer reviews and commits.

## 11. Decisions on the review questions

Decided on 2026-12-29. Reviewers can still argue for the alternative.

| # | Question | Decision | Alternative that was considered |
|---|---|---|---|
| 1 | Event naming | **Base UI's naming:** `onCheckedChange`, `onValueChange`, `onOpenChange` (section 7) | `onChange` like native inputs: familiar, but it hides that the callback receives a value, not an event, and differs from Base UI's docs |
| 2 | Icons | **An icon name string** (`leadingIcon="add"`) for the Material Icons Round font | A React node (any icon library) or both: more flexible, but every app could use different icons from Figma |
| 3 | Fonts for the non-default typefaces | **On-demand Google Fonts, like the Lit package** (section 5.6) | Left to apps: no Google requests from the package, but picking a font would silently do nothing |
| 4 | Storybook hosting | **A separate Dokploy app** (section 5.8) | Served under the existing Storybook's domain: one host, but couples the two deployments |
| 5 | Shared code with the Lit package | **No shared code; two implementations** | A shared CSS source compiled into both: needs a new build step feeding both packages and changes to both skills, while Shadow DOM CSS (`:host`, slots, parts) and light-DOM React CSS differ enough that much would stay per package. Drift is handled by the shared tokens, Figma sizes and token-probe tests (section 12) |
| - | Styling | **Plain CSS with `cc-` classes in `@layer cc-components`** (section 5.3) | See the table in section 5.3 |
| - | The public site | **Unchanged: Lit only.** It doesn't install, use or mention the React package, and `bump-site.yml` is unchanged | A "Using it in React" page with JSX snippets and no React on the site, or live React demos with `@astrojs/react` (React JavaScript on the site, and `bump-site.yml` pinning a third package). Either can be added later |

## 12. Risks

| Risk | Mitigation |
|---|---|
| The two packages drift apart visually | Both follow the same Figma, tokens and test approach (token probes, Figma sizes). Design reviews compare both Storybooks |
| Double the work for every Figma change | Track both packages in the inventory tables. The skill makes each change repeatable |
| Base UI lacks a component (Calendar) or changes its API | Check coverage per component. Pin a minor range and upgrade deliberately |
| `"use client"` or CSS handling breaks in Next.js | Rules from day one (section 5.5), plus a Next.js test app in Phase 4 |
| Class-name clashes from global `cc-` classes | Prefix, plus `@layer`. CSS Modules are the fallback (section 5.3) |

## 13. Left to the implementer

- Exact Vite build configuration and the asset-copy script.
- The className merge helper and its name.
- Test helper names and structure.
- The cross-links between the two Storybooks.
