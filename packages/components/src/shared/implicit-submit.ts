const isSubmitButton = (el: Element) =>
  (el.localName === 'button' || el.localName === 'input' || el.localName === 'cc-button') &&
  (el as HTMLButtonElement).type === 'submit';

/**
 * Submits `form` when Enter is pressed in a text field, as browsers do for a native `<input>`: through the form's
 * default (first) submit button, and not at all when that button is disabled. Without a submit button the form submits
 * directly. Waits for the event to finish, so an app listener can still call `preventDefault()`.
 * @internal
 */
export function submitOnEnter(event: KeyboardEvent, form: HTMLFormElement | null) {
  if (event.key !== 'Enter' || event.isComposing || !form) return;
  setTimeout(() => {
    if (event.defaultPrevented) return;
    const button = [...form.elements].find(isSubmitButton) as HTMLElement | undefined;
    if (!button) form.requestSubmit();
    else if (!button.matches(':disabled')) button.click();
  });
}
