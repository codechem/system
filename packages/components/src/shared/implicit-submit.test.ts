import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../button/cc-button.js';
import '../number-input-stepper/cc-number-input-stepper.js';
import '../search-bar/cc-search-bar.js';
import '../text-input/cc-text-input.js';

const fields = ['cc-text-input', 'cc-search-bar', 'cc-number-input-stepper'];

async function pressEnter(field: string, buttons: string) {
  document.body.innerHTML = `<form><${field} aria-label="Field"></${field}>${buttons}</form>`;
  const el = document.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>(field)!;
  await el.updateComplete;
  const submit = vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    return event.submitter;
  });
  document.querySelector('form')!.addEventListener('submit', submit);
  el.shadowRoot!.querySelector('input')!.focus();
  await userEvent.keyboard('{Enter}');
  await new Promise((resolve) => setTimeout(resolve));
  return submit;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe.each(fields)('Enter in %s', (field) => {
  it.each([
    '<button disabled>Save</button>',
    '<input type="submit" disabled>',
    '<cc-button type="submit" disabled>Save</cc-button>',
    '<fieldset disabled><button>Save</button></fieldset>',
    '<button disabled>Save</button><button>Save as</button>',
  ])('does not submit when the default button is disabled: %s', async (buttons) => {
    expect(await pressEnter(field, buttons)).not.toHaveBeenCalled();
  });

  it('submits through the first submit button, so its name and value are sent', async () => {
    const submit = await pressEnter(
      field,
      '<button type="button">Cancel</button><button name="action" value="save">Save</button><button name="action" value="copy">Copy</button>',
    );
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit).toHaveReturnedWith(document.querySelector('button[value="save"]'));
  });

  it('submits once through an enabled cc-button', async () => {
    expect(await pressEnter(field, '<cc-button type="submit">Save</cc-button>')).toHaveBeenCalledTimes(1);
  });

  it('submits when the form has no submit button', async () => {
    expect(await pressEnter(field, '<cc-button>Cancel</cc-button>')).toHaveBeenCalledTimes(1);
  });
});
