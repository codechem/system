# Alert update (`<cc-alert>`)

## Goal

Step 3 of [the Figma update workflow](../figma-update-workflow.md) for `cc-alert`, bucket **Style tweak** ([triage](2026-12-03-component-triage.md)). Align the alert with the Alert set in the new Figma file (`v85quD774pp0PKYMRdMVb7`, set `845:8502`) without changing its API. This is one of the three components that make the Light theme readable.

## What changed in Figma

Compared with the old file (`K7Z7bb2IjqiyDjik5qjEoN`, same set id) by variable ID, for all 16 variants:

| Part | Old | New | Change |
|---|---|---|---|
| Container radius | `radius` | `radius-lg` | different variable |
| Subtle title, description, action label, close icon | `Alert/<kind>/contrast` | `Alert/<kind>/highest contrast` | different variable |
| Subtle icon, Error / Info / Success | `Alert/<kind>/light` | `Alert/<kind>/high contrast` | same variable, renamed |
| **Subtle icon, Warning** | `Alert/warning/light` | **`Alert/warning/highest contrast`** | different variable, Warning only |
| Subtle background | `Alert/<kind>/dark` | `Alert/<kind>/low contrast` | same variable, renamed |
| Subtle top bar (4 px inside stroke) | `Alert/<kind>/main` | same | none |
| Solid background / text / icon | `main` / `contrast` / `contrast` | same | none |
| Padding, gaps, sizes, layout, properties | 16 px padding, gap-2, 40 px description indent, 400 × 92 | same | none |
| Background blur effect on the container | present | present | none (never coded) |

The old file bound the Error subtle action label to `Alert/warning/contrast`; the new file binds every subtle action label to its own family's `highest contrast`.

## What changed in code

`packages/components/src/alert/cc-alert.ts`, styles only:

- Container `border-radius`: `--cc-radius` → `--cc-radius-lg`. The action and close buttons keep `--cc-radius`, as Figma binds them.
- Subtle text (title, description, action label and close icon, which inherit it): `--cc-alert-<kind>-contrast` → `--cc-alert-<kind>-highest-contrast`. Solid keeps `--cc-alert-<kind>-contrast`, now set on the solid rule itself.
- Subtle icon, exactly as Figma binds it: `--cc-alert-<kind>-high-contrast` for Error, Info and Success, and `--cc-alert-warning-highest-contrast` for Warning (see Designer questions).
- The private variables moved off the deprecated token names: `--_dark` → `--_subtle-bg` (`-low-contrast`), `--_light` → `--_subtle-icon`, and a new `--_subtle-text`. Same values for the background; the component no longer reads any alias that the next breaking tokens release removes.

No change to attributes (`status`, `variant`, `dismissible`, `close-label`), defaults, slots, parts, events or stories.

`cc-alert.test.ts`: 10 new tests, 21 in total.

- Subtle, per status: background, text, icon, close icon and top bar against the expected tokens.
- Solid, per status: background, text and icon.
- Subtle text in the Light theme is `highest-contrast`, not white.
- The container radius is `radius-lg` while the close button keeps `radius`. Checked under `data-cc-radius="round"`, because both tokens are 8 px in the default Soft style.

## Verification

- `tsc --noEmit` passes; `npm run build` passes; 25 files and 605 component tests pass (21 for `cc-alert`).
- Mutations, each failing at least one test: the old container radius (1), subtle text back to `contrast` (5), the Warning icon on `high-contrast` (1), solid without its own text colour (4).
- **Against the baseline `alert.png`** (Dark, regenerated from `figma-baseline-2026-12-02`): 0.83 % of pixels differ, and the differences are exactly these:
  1. **Corners, all 16 alerts:** 4 px → 8 px.
  2. **Subtle text, all 8 subtle alerts:** title, description, ACTION label and close icon move to `highest contrast` (lighter in Dark).
  3. **Subtle Warning icon only:** `high contrast` (#edc888) → `highest contrast` (#f7e5c6). This is the one difference beyond the expected two; it follows the Figma binding (decision: apply what Figma binds).

  Nothing else differs: the Error, Info and Success subtle icons, the subtle backgrounds, the 4 px top bars and all Solid fills are pixel-identical. `alert.focus.png` differs by the same 0.84 %, so the focus ring is unchanged.
- In Chrome:
  - Dark matches the new Figma screenshot.
  - Light: the subtle alerts now show dark text on the pale backgrounds, where before it was white on pale.
  - Hover tints the action button, and Tab shows the green focus ring on the close button, both as before.

## Designer questions

1. **Warning subtle icon:** it is the only subtle icon on `highest contrast`; Error, Info and Success use `high contrast`, and the old file had all four on the same tier. Slip or intended? Coded as bound.
2. **Background blur:** every variant still carries a background blur effect that the component has never drawn. Keep it as decoration in Figma only, or should it be coded?
