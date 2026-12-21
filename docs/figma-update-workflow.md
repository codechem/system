# Design System Update Workflow

2 December 2026 · source: https://claude.ai/artifact/8b7asyYz33yN9LR6ddq1fv

Updating the coded library to the new Figma file is a two-layer job: sync the tokens first, then touch only the components the token diff does not already fix. Most "colour" changes should land in `@codechem/tokens` alone and reach every component (23 on 2026-12-02) without a component edit.

## At a glance

![Update flow: sync tokens, triage into four buckets, verify, release](update-flow.png)

The tokens are one PR and one release on their own. The triage then sends each component down one of four lanes, and only the two right-hand lanes touch component code.

## Step 0: Prepare

Freeze what you have before anything changes, so every later diff has a fixed "before" side.

1. **Confirm the new file.** Get its file key and note whether it replaces the old file or lives beside it. Create a read-only Figma session on it. Check that its variable collections still have the same names and modes as the old file (Primitives, the semantic colour collection, typography desktop/mobile, spacing, radius, icon size), because the export files in `packages/tokens/src` are one per collection and mode.

   Result for the 2026-12-02 update (new file `v85quD774pp0PKYMRdMVb7`, a copy of `K7Z7bb2IjqiyDjik5qjEoN` with the same page ids):

   | Collection | Modes | Variables | Today in `packages/tokens/src` |
   | --- | --- | --- | --- |
   | Primitives | Mode 1 | 166 | `primitives.tokens.json`, 148 (18 added, none removed) |
   | Color Tokens | Dark, Light, ~~Tereza's glupost~~ | 122 | `color.tokens.json`, Dark only, 109 (49 added, 36 removed: the light/dark/lightest/shade scale became highest/high/low/lowest contrast) |
   | Typography | Desktop, Mobile | 46 | `typography-desktop.tokens.json`, `typography-mobile.tokens.json`, unchanged |
   | Spacing | Mode 1 | 47 | `spacing.tokens.json`, unchanged |
   | Corner Radius | Mode 1 | 2 | `corner-radius.tokens.json`, unchanged |
   | Icon Size | Mode 1 | 5 | `icon-size.tokens.json`, unchanged |
   | Theme Colors | Green, Blue, Teal, Gray, Red | 6 | new |
   | Typography Style | Kumbh Sans, Inter, IBM Plex Sans, Manrope, Geist, Quicksand, Outfit | 1 | new |
   | Radius Style | Soft, Sharp, Round | 3 | new (`radius-sm`, `radius-lg`, `Badge/BadgeRadius`) |

   Ignore the "Tereza's glupost" colour mode and the "Test" page: they are test data. Do not export that mode, and leave the page out of the triage.
2. **Freeze the token baseline.** On `main`, run `npm run build -w @codechem/tokens` and copy `packages/tokens/dist/tokens.css` to `docs/baseline/<date>/tokens.before.css`. This file is the only thing the token review compares against.
3. **Freeze the visual baseline.** Start Storybook (`npm run storybook -- --no-open`), then run `node scripts/baseline-screenshots.mjs docs/baseline/<date>`. It finds every `components-<name>--all-variants` story by itself and writes `<name>.png` (as rendered) and `<name>.focus.png` (after one Tab) for each; stop Storybook afterwards. `<name>` comes from the story title, so `Text area` gives `text-area.png` although the folder is `textarea`. Hover is not captured; check it by hand in the Step 3 visual check. The PNGs are not committed (`docs/baseline/**/*.png` is ignored by git): commit only `tokens.before.css` and a `README.md` in the baseline folder that names the commit the screenshots come from and how to regenerate them ([2026-12-02 example](baseline/2026-12-02/README.md)). Also take `get_screenshot` of each old component set in Figma, so you can tell a Figma change from a code regression later.
4. **Tag it.** `git tag figma-baseline-<date>` on `main` at the commit the baseline was taken from, before the tokens PR merges, and push the tag. The screenshots are regenerated from this tag whenever they are needed, so everyone compares against the same code without storing images.
5. **Branch per layer.** One branch for the tokens, then one branch per component, each cut from `main` after the tokens branch has merged. Do not mix token and component changes in one PR: the token PR is reviewed as a value diff, the component PRs as code.
6. **Agree the buckets.** Everyone triaging in Step 2 uses the same four labels: Unchanged, Token-only, Style tweak, Structural. The label decides how much of the create skill a component goes through.

## Step 1: Sync the tokens

Most colour changes end here. The components read every colour, size and font from `--cc-*` tokens, and the tests compare colours against token probes, not hard-coded values, so a token whose value changes needs no component edit and no test edit.

1. **Re-export the variables.** In the new Figma file, open Variables and export each collection as Design Tokens JSON (the files in `packages/tokens/src` already carry `com.figma.variableId` extensions, so they came from this export). Overwrite the seven `*.tokens.json` files with the same names. A collection that was renamed or split in Figma needs its filename and the Style Dictionary config updated in the same PR.

   For the 2026-12-02 update this also means (decided 2026-12-02):
   - Color Tokens is exported in both Dark and Light. Figma writes one file per mode, so Light becomes a new file next to `color.tokens.json`.
   - Theme Colors, Typography Style and Radius Style become token files too, one per mode.
   - Today the Style Dictionary config builds one set of values (it skips `typography-mobile.tokens.json`). The tokens PR decides how the extra modes reach CSS, for example a selector or attribute per mode, and keeps today's default output (Dark, Kumbh Sans) unchanged.
2. **Rebuild and diff.** Run `npm run build -w @codechem/tokens`, then diff `dist/tokens.css` against `tokens.before.css` from Step 0. Review only this CSS diff. The JSON diff is noise: every `com.figma.variableId` changes with the new file even when the value is identical.
3. **Classify every line.** Each changed token falls in one of four classes, and each class has a fixed consequence:

| Class | What the diff shows | Consequence |
| --- | --- | --- |
| Value change | same name, new value | nothing to do in components; note it in the write-up |
| Added | new name | optional; a component adopts it in Step 3 only if its Figma binding changed |
| Renamed | one removed, one added, same value | keep the old name as a deprecated alias in Style Dictionary, or plan a major release |
| Removed | name gone | grep all usages first; removing without a breaking bump fails the tokens release workflow |

4. **Grep the consumers.** For every renamed or removed token, run `grep -rn -- '--cc-<name>' packages/components/src apps` and list each hit under that token in the write-up. These hits are the first entries in the Step 2 triage table.
5. **Check the semantic layer.** An alias that now points at a different primitive shows up as a plain value change, which is right. A semantic token that lost its alias and became a raw hex is a Figma mistake; add it to the designer questions.
6. **Write it up.** Create `docs/superpowers/<date>-tokens-sync.md` with the four-class table filled in, the grep results, and the designer questions.
7. **Open the tokens PR.** It contains only `packages/tokens/src`, the config if a collection changed, and the write-up. The reviewer reads the CSS diff table, not the JSON. Nothing in `packages/components` moves in this PR.

## Step 2: Triage the components

After the tokens PR merges, decide per component how much work it is before anyone opens an editor. One person can triage them all in an afternoon; the table below is the shared record. It lists every component in `packages/components/src`; [When a component is added](#when-a-component-is-added) keeps it complete.

For each component, open the old and new component sets side by side: `get_screenshot` on both, then step B of `figma-inspect.md` on the new set. Compare three things against the code: the variant properties and sizes, the padding, gap, radius and opacity values, and the bound variable names. Then pick the bucket:

- **Unchanged.** Same properties, same values, same bindings. Re-screenshot the story after the token merge and move on.
- **Token-only.** The only differences are colours that Step 1 already changed. No code edit. The before/after screenshot pair is the whole PR, or several of these share one PR.
- **Style tweak.** A padding, gap, radius, opacity or size value changed, or a binding moved to a different token (border now uses `--cc-border-high-contrast`, say). CSS edit plus the `it.each` size rows in the test. Stories stay.
- **Structural.** A variant, size, state, slot or property was added, removed or renamed. This is the only bucket that goes through the full create skill, including the mandatory review.

| Component | Code folder | Figma page (old and new file) | Bucket | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| Accordion | `accordion` | 920:3154 | Token-only |  | Triaged 2026-12-03 |
| Alert | `alert` | 829:3878 | Style tweak |  | Triaged 2026-12-03 |
| Avatar | `avatar` | 337:2711 | Token-only |  | Triaged 2026-12-03 |
| Badge | `badge` | 472:3646 | Structural |  | Triaged 2026-12-03 |
| Button | `button` | 304:85127 | Style tweak |  | Triaged 2026-12-03 |
| Calendar | `calendar` | 1115:293 | Style tweak |  | Triaged 2026-12-03 |
| Checkbox | `checkbox` | 373:2255 | Style tweak |  | Triaged 2026-12-03 |
| Chip | `chip` | 472:2135 | Style tweak |  | Triaged 2026-12-03 |
| Dialog | `dialog` | 373:2257 | Style tweak |  | Triaged 2026-12-03 |
| Link | `link` | 1188:3571 | Structural |  | Triaged 2026-12-03 |
| List item | `list-item` | 330:1871 | Style tweak |  | Triaged 2026-12-03 |
| Navigation drawer | `navigation-drawer` | 386:1149 | Style tweak |  | Triaged 2026-12-03 |
| Number input stepper | `number-input-stepper` | 337:653 | Style tweak |  | Triaged 2026-12-03 |
| Pagination | `pagination` | 337:2638 | Structural |  | Triaged 2026-12-03 |
| Radio group | `radio` | 513:2383 | Style tweak |  | Triaged 2026-12-03 |
| Search bar | `search-bar` | 313:2181 | Style tweak |  | Triaged 2026-12-03 |
| Switch | `switch` | 337:2699 | Style tweak |  | Triaged 2026-12-03 |
| Tabs | `tab` | 337:2560 | Style tweak |  | Triaged 2026-12-03 |
| Table header | `table-header` | 6274:26762 (new file only; already built from it) | Style tweak |  | Triaged 2026-12-03 |
| Table | `table` | none: built from the Absence Platform file (`iqdWuxk7IWGg6PbPIYUJ6T`, 2182:22062) | Unchanged |  | Triaged 2026-12-03 |
| Text input | `text-input` | 306:19096 | Style tweak |  | Triaged 2026-12-03 |
| Textarea | `textarea` | 337:2559 | Style tweak |  | Triaged 2026-12-03 |
| Tooltip | `tooltip` | 373:2956 | Structural |  | Triaged 2026-12-03 |
| Favourite button | none yet | 304:85127 (set 3866:9187) | New component |  | Triaged 2026-12-03 |
| Split button | none yet | 304:85127 (set 6275:27663, new file only) | New component |  | Triaged 2026-12-03 |
| Scrollbar | none yet | 769:2687 (set 769:2698) | New component |  | Triaged 2026-12-03 |

The new file is a copy of the old one, so every page keeps its id; one column covers both. Table has no page in the design-system file: triage it against the Table header page and the token diff only. Favourite button, Split button and Scrollbar have no code yet and go through `create-cc-component` (decided 2026-12-03). The per-component differences behind each bucket are in [the 2026-12-03 triage](superpowers/2026-12-03-component-triage.md).

## Step 3: Update a component

One component per branch, one person per component, and the bucket from Step 2 decides which sections of `create-cc-component` apply. The skill was written for a blank folder; reuse its rules, not its order.

1. **Inspect the new set** (skill section 1, steps 3 to 5). Find the component set in the new file, run step B, take the screenshot. Compare the output with the current `cc-<name>.ts` and write the differences down before editing: changed values, changed bindings, changed properties.
2. **Keep the public API stable.** Attribute names, values and defaults stay as they are unless Figma renamed a property. A Figma rename becomes a new attribute value with the old one still accepted and logged as deprecated, so consumers on the published package do not break on a patch release.
3. **Edit by bucket.**
   - Token-only: no edit. Skip to step 5.
   - Style tweak: change the `--_*` private variable layer and the per-attribute selectors (skill section 2, Styles). Update the `it.each` pixel rows in the test to the new Figma sizes. Do not touch stories.
   - Structural: follow skill sections 2 to 4 for the new part only. New variants get a story row in `AllVariants`, a test per behaviour, and a line in the JSDoc so the Custom Elements Manifest and Storybook controls refresh.
4. **Verify** (skill section 6). Typecheck, Vitest, build. Then the visual check: open `components-<name>--all-variants` beside the new Figma screenshot and the Step 0 baseline PNGs (`<name>.png` and `<name>.focus.png`), and check hover by hand. Every pixel that moved must be explained by either the token diff or the Step 2 notes; anything else is a regression.
5. **Write it up.** Create `docs/superpowers/<date>-<name>-update.md` with: Goal, What changed in Figma, What changed in code, Verification, Designer questions. For Token-only components a short entry in one shared `<date>-token-only-components.md` is enough.
6. **Review by bucket.** Structural goes through skill section 8 unchanged: a read-only reviewer agent with the write-up as the spec, findings fixed, a Review section appended. Style tweak gets a normal PR review. Token-only needs only the screenshot pair.
7. **Open the PR.** Branch `component/<name>`, title `cc-<name>: align with <new file name>`, body links the write-up and shows the before/after screenshots. The agent never commits; the owner does.

Structural components are the only ones with real risk, so do them last and after the Style tweak PRs have settled the shared patterns.

## Step 4: Verify the whole

Per-component checks prove each PR; this step proves the library still fits together after all of them merge.

1. **Full test run.** `npm run build` then `npm test` from the root on `main`. Token-only components must pass with no test edits; a failure there means a token was renamed or removed and a component still reads the old name.
2. **Visual sweep.** Regenerate the baseline from the `figma-baseline-<date>` tag (steps in the baseline folder's `README.md`), then capture the merged `main` into `docs/baseline/<date>-after` on the same machine, and compare the two folders file by file. Every story that changed should map to a row in the triage table. A changed story with no row is a missed component; a row with an unchanged story is a missed edit. A PNG in the sweep with no baseline PNG is a component added during the update: it needs a triage row (see below).
3. **Storybook docs.** Restart Storybook and open the Tokens MDX page: it should list the new values. Open the Docs tab of any Structural component to confirm the manifest picked up new properties.
4. **The site.** Run `npm run dev -w @codechem/site` and check the theming lab and the component showcase. The site pins published package versions, so until the release in Step 5 it still shows the old library; this check is for the Astro pages that use tokens directly.
5. **Consumers.** If a product repo already depends on `@codechem/components`, install the prerelease (`next` dist-tag) there and open its main screens. This is the only check that catches a token rename the library itself never reads.

## Step 5: Release

Two packages, released in order, with the version chosen by the Step 1 classes.

1. **Tokens first.** After the tokens PR merges, push `tokens-vX.Y.Z`. Value changes and additions alone are a minor bump. Any removed token, or a rename without an alias, is a major bump; the release workflow refuses a removal without one. Use a prerelease (`-next.0`) if the consumer check in Step 4 has not happened yet.
2. **Components second.** After the component PRs merge, push `components-vX.Y.Z`. The workflow pins the tokens dependency to the version just published. Minor if only styles moved and no attribute changed; major if a Structural PR removed or renamed an attribute.
3. **Site.** `bump-site.yml` pins the new versions. A patch bump deploys on its own; a minor or major opens a PR that someone merges after a look at system.codechem.dev on the preview.
4. **Repoint the sources.** Replace the old Figma file link wherever the repo names it: `web-component-library-plan.md`, the `create-cc-component` skill and its `figma-inspect.md`, `apps/site/PRODUCT.md`, and the Storybook Getting started MDX. One small PR, so the next person who runs the skill lands in the right file.
5. **Plan file.** The section 7 inventory rows stay `Done`. Add the update write-up link beside the create write-up on each changed row, and update any wave note in section 6 that a Structural change made wrong.
6. **Changelog.** `scripts/release-notes.mjs` builds the GitHub Release notes from the commits, so commit titles should name the component and the bucket (`cc-button: style tweak, new padding and radius`).

## When a component is added

The workflow covers every component automatically as long as each new one follows the `create-cc-component` skill, which always writes an `AllVariants` story (`components-<name>--all-variants`). Nothing else in the scripts or Storybook needs to change. Three things are manual:

1. **Add its row to the Step 2 triage table**: component name, code folder, Figma page id (or the source file and frame when it does not come from the design-system file, as for Table). Do this in the same PR that adds the component.
2. **If an update is in progress** (a `figma-baseline-<date>` tag exists and Step 4 has not run yet), the new component has no "before": it is not in the tagged code. It starts in the **Unchanged** bucket, and in the Step 4 sweep it shows up as a PNG with no baseline PNG. To capture just that component, for example to check it on its own, run `node scripts/baseline-screenshots.mjs <folder> --only <name>` with Storybook running.
3. **If no update is in progress**, there is nothing to do: the next update's Step 0 baseline and its Step 4 sweep pick the component up by themselves.

`--only` takes a comma-separated list (`--only table,table-header`) and fails if a name has no `--all-variants` story, so a typo cannot silently skip a component.

## Make it repeatable: two skills beside create-cc-component

The steps above are mostly mechanical, and the next Figma revision will need them again. Two skills in `.claude/skills` would make the second run a one-line command per component.

**`/sync-cc-tokens <figma-url>`** does Step 1. It reads the variable collections of the linked file through `get_variable_defs`, writes the `*.tokens.json` files, rebuilds, diffs `dist/tokens.css` against the committed baseline, prints the four-class table, greps consumers for removed and renamed names, and writes `docs/superpowers/<date>-tokens-sync.md`. It never commits.

**`/update-cc-component <figma-url> <cc-name>`** does Steps 2 and 3 for one component. Its sections map onto the create skill:

| Section | Create skill | Update skill |
| --- | --- | --- |
| 1 Read the design | find the set, inspect, screenshot, read the plan | same, then diff the inspection against the existing `cc-<name>.ts` and print the bucket |
| 2 Conventions | all rules | all rules, plus: public API stays stable, renames become deprecated aliases |
| 3 Stories | write them | touch only for Structural |
| 4 Tests | write them | update `it.each` sizes for Style tweak; add behaviour tests for Structural |
| 5 Register | index, exports, README | nothing |
| 6 Verify | checks and visual | checks and visual against both the Figma screenshot and the baseline PNG |
| 7 Write-up | create doc | `<date>-<name>-update.md` with a What changed in Figma section |
| 8 Review | always | Structural only; Style tweak gets a PR review |
| 9 Plan | mark Done | append the update link to the row |
| 10 Report | summary | summary plus the bucket and the list of uncommitted files |

Both skills share `figma-inspect.md`. The baseline screenshot script from Step 0 belongs in `scripts/` so both the update skill and Step 4 can call it.

## Prompts for Claude

This file is committed as `docs/figma-update-workflow.md`. Claude Code in the repo cannot open a claude.ai link, but it reads that file on every run, and `create-cc-component` already lives beside it in `.claude/skills`. Then each person pastes one of the two prompts below with the links filled in.

Step 1.1, the variables export, is done by a person in Figma (Variables panel, Export). Claude starts from the JSON files once they are in `packages/tokens/src`.

**Setup, once, by whoever starts (lands the files and the baseline):**

```markdown
We are updating the component library to a new Figma file. The method is in ~/Desktop/cc-figma-update (a folder, read its README.md first).
New Figma file: <link>
1. Copy figma-update-workflow.md and update-flow.png into docs/, and scripts/baseline-screenshots.mjs into scripts/. Read docs/figma-update-workflow.md in full.
2. Do Step 0 on main: build the tokens and save packages/tokens/dist/tokens.css as docs/baseline/<today>/tokens.before.css; start Storybook, run the screenshot script into the same folder, then stop Storybook.
3. Open the new Figma file read-only and tell me whether its variable collections and modes match the seven files in packages/tokens/src, and which component pages it has that the old file (K7Z7bb2IjqiyDjik5qjEoN) does not.
Show me the baseline folder listing and the collection comparison, then stop. Do not commit.
```

**Tokens, once, by one person:**

```markdown
Follow docs/figma-update-workflow.md, Step 0 and Step 1.
New Figma file: <link>
The exported variable JSON files from the new file are already in packages/tokens/src.
1. If docs/baseline/<date>/tokens.before.css does not exist, create it from main first (Step 0).
2. Rebuild the tokens, diff dist/tokens.css against the baseline, and show me the four-class table (value change, added, renamed, removed) before doing anything else.
3. Grep packages/components/src and apps for every renamed or removed token and list the hits under each.
4. Write docs/superpowers/<date>-tokens-sync.md with the table, the grep results and the designer questions.
Touch only packages/tokens and docs. Do not commit.
```

**One component, by its owner:**

```markdown
Follow docs/figma-update-workflow.md, Steps 2 and 3, for cc-<name>.
New Figma file, the <Name> page: <link>
This is an update, not a new component: cc-<name> exists in packages/components/src/<name>. Use the rules in .claude/skills/create-cc-component/SKILL.md section 2 and figma-inspect.md, but skip its section 5 (registration).
1. Find the component set in the new file, run figma-inspect step B and get_screenshot, and compare the result with the current cc-<name>.ts. Report the bucket (Unchanged, Token-only, Style tweak or Structural) and the list of differences, then stop and wait for my OK.
2. After my OK, apply only what the bucket calls for. Keep attribute names, values and defaults stable; a Figma rename becomes a new value with the old one still accepted.
3. Verify per skill section 6, including the visual check against both the new Figma screenshot and docs/baseline/<date>/<name>.png, with hover and Tab focus.
4. Write docs/superpowers/<date>-<name>-update.md (Goal, What changed in Figma, What changed in code, Verification, Designer questions).
5. Run the skill's section 8 review only if the bucket is Structural.
Do not commit.
```

The stop after step 1 is deliberate: the bucket goes into the triage table before any code moves, so two people never discover mid-edit that they disagree on scope.

## Open questions before starting

- [ ] Does the new file replace the old one, or do both stay live? The repo links, the skill and the plan can point at only one.
- [x] Did any variable collection or mode change name in the new file? That changes the export filenames and the Style Dictionary config. **Yes** (2026-12-02): three collections were added and Color Tokens gained a Light mode; the six existing collection names are unchanged. See Step 0.1.
- [ ] Policy for renamed tokens: deprecated aliases kept for one minor release, or a straight major bump of `@codechem/tokens`?
- [x] ~~Are Avatar, Navigation drawer and Scrollbar (in Figma, not in code) part of this update?~~ Avatar and Navigation drawer are now in the code and in the triage table. Scrollbar is still Figma-only.
- [x] Are the "Tereza's glupost" colour mode and the "Test" page real? **No**, test data. Both are ignored: the mode is not exported and the page is not triaged (2026-12-02).
- [x] Do Theme Colors, Typography Style and Radius Style become token files? **Yes** (2026-12-02).
- [x] Is the Color Tokens Light mode exported? **Yes** (2026-12-02).
- [ ] Who owns which component? Fill the Owner column in Step 2 before the tokens PR merges.
- [x] Should the baseline screenshots be committed under `docs/baseline/` or kept out of git and regenerated from the tag? **Regenerated from the tag** (decided 2026-12-03): only `tokens.before.css` and a README with the commit reference are committed.
- [ ] Is there a product repo already on `@codechem/components` that can serve as the consumer check in Step 4?
