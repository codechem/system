# Text fields: submit on Enter, input on form reset

## Goal

Make the text fields behave in forms the way apps expect from native inputs. An evaluation of the components in a React 19 app found three problems:

- Enter in a text field didn't submit the surrounding form;
- `form.reset()` reset the field without any event, so app state (for example React state) kept the old value;
- the `@fires change` docs said "on blur", but `change` also fires on Enter.

## Cause

- **Enter.** A native `<input>` submits its form on Enter (implicit submission). The components' real `<input>` lives in their shadow root, where it has no form owner, so the browser has no form to submit. The host is form-associated, but browsers don't do implicit submission for custom elements.
- **Reset.** `formResetCallback()` set `this.value` back to the `value` attribute without dispatching anything.

## Steps taken

1. **Enter submits the form** in `cc-search-bar`, `cc-text-input` and `cc-number-input-stepper`. A `keydown` listener on the inner input calls `this.internals.form?.requestSubmit()`:
   - only for Enter, and not while an IME is composing (`event.isComposing`);
   - inside `setTimeout`, so it runs after the event has finished bubbling. If an app listener called `preventDefault()` (for example to add a chip on Enter), nothing is submitted;
   - `requestSubmit()` runs constraint validation, so an empty `required` field blocks the submit and shows the browser's message;
   - not in `cc-textarea`, where Enter inserts a new line.
2. **Form reset fires `input`** in all four text controls (`cc-search-bar`, `cc-text-input`, `cc-textarea`, `cc-number-input-stepper`). `formResetCallback()` restores the `value` attribute and dispatches a bubbling, composed `input` event, only when the value actually changed.
3. **Docs:** `@fires change` now says "on Enter or blur" (except `cc-textarea`), and `@fires input` mentions the form reset.

## Decisions

- **Firing `input` on reset differs from native inputs and other libraries.** Native inputs fire no event on reset, and neither do Shoelace (`sl-input`), Material Web (text field) or Web Awesome (`wa-input`, own code checked). We do it anyway so that apps keeping field values in state (React `onInput`, Vue `v-model`) stay in sync without an `onReset` handler on every form. The event is untrusted (`isTrusted` is `false`), so apps can tell it apart from typing if they need to.
- **Enter submits even with several fields and no submit button.** Native inputs skip implicit submission in that case. Validation still runs, so required fields still block it.

## Verification

- 28 new browser tests:
  - **Enter** (search bar, text input, number input stepper): submits once; `change` fires on Enter after an edit; other keys don't submit; `preventDefault()` in an app listener cancels; IME composition doesn't submit; required and empty blocks it (text input, stepper); no error outside a form;
  - **Reset** (all four): fires `input` once with the initial value; fires nothing when the value didn't change.
- `npm run test:coverage -w @codechem/components`: 25 files, 643 tests pass; coverage 97.78% statements, 90.72% branches.
- `tsc --noEmit` passes.

## Left out

- **A disabled submit button doesn't block Enter.** Native implicit submission does nothing when the form's first submit button is disabled; ours still submits. Apps that disable "Save" until the form is valid should also check validity in `onSubmit`.
- **Other components** with similar form behaviour (checkbox, switch, radio) were not changed.
