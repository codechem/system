import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '@codechem/tokens/tokens.css';
import './cc-checkbox.js';
import type { CcCheckbox } from './cc-checkbox.js';

async function render(markup: string) {
  document.body.innerHTML = markup;
  const el = document.querySelector('cc-checkbox') as CcCheckbox;
  await el.updateComplete;
  return el;
}

const input = (el: CcCheckbox) => el.shadowRoot!.querySelector('input')!;
const icon = (el: CcCheckbox) => el.shadowRoot!.querySelector('.material-icon')!;

const clickLabelText = (el: CcCheckbox, options = {}) =>
  userEvent.click(el, { position: { x: el.offsetWidth - 4, y: el.offsetHeight / 2 }, ...options });

const tokenColor = (token: string) => {
  const probe = document.createElement('div');
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  return getComputedStyle(probe).color;
};

afterEach(async () => {
  await userEvent.unhover(document.body);
  document.body.innerHTML = '';
});

describe('cc-checkbox', () => {
  it('defaults to an unchecked medium checkbox', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    expect(el.checked).toBe(false);
    expect(el.getAttribute('size')).toBe('medium');
    expect(input(el).checked).toBe(false);
  });

  it('toggles on click and fires change', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('toggles when the label text is clicked', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    await clickLabelText(el);
    expect(el.checked).toBe(true);
  });

  it('is already updated when input fires', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    const seen: boolean[] = [];
    el.addEventListener('input', () => seen.push(el.checked));
    el.click();
    expect(seen).toEqual([true]);
  });

  it('keeps the inner input in sync when a listener reverts the change', async () => {
    const el = await render('<cc-checkbox checked>Remember me</cc-checkbox>');
    el.addEventListener('change', () => (el.checked = true));
    el.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(input(el).checked).toBe(true);
  });

  it('toggles with the keyboard', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    el.focus();
    await userEvent.keyboard(' ');
    expect(el.checked).toBe(true);
  });

  it('does not toggle when disabled', async () => {
    const el = await render('<cc-checkbox disabled>Remember me</cc-checkbox>');
    el.click();
    await clickLabelText(el, { force: true });
    await el.updateComplete;
    expect(el.checked).toBe(false);
  });

  it('is a checkbox named by its slotted text', async () => {
    await render('<cc-checkbox>Remember me</cc-checkbox>');
    await expect.element(page.getByRole('checkbox', { name: 'Remember me', exact: true })).toBeVisible();
  });

  it('is named by aria-label when it has no text', async () => {
    await render('<cc-checkbox aria-label="Select row"></cc-checkbox>');
    await expect.element(page.getByRole('checkbox', { name: 'Select row', exact: true })).toBeVisible();
  });

  it('uses the Figma colours', async () => {
    const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
    expect(getComputedStyle(icon(el)).color).toBe(tokenColor('--cc-border-medium-contrast'));
    el.checked = true;
    await el.updateComplete;
    expect(getComputedStyle(icon(el)).color).toBe(tokenColor('--cc-accent-high-contrast'));
  });

  describe('state colours, as bound in the new Figma file', () => {
    const color = (el: CcCheckbox) => getComputedStyle(icon(el)).color;
    const label = (el: CcCheckbox) => getComputedStyle(el.shadowRoot!.querySelector('label')!);

    it.each([
      [false, '--cc-border-low-contrast'],
      [true, '--cc-accent-low-contrast'],
    ])('hover with checked=%s turns the box %s', async (checked, token) => {
      const el = await render(`<cc-checkbox ${checked ? 'checked' : ''}>Remember me</cc-checkbox>`);
      el.checked = checked;
      await el.updateComplete;
      await userEvent.hover(el);
      expect(color(el)).toBe(tokenColor(token));
    });

    it('keyboard focus turns an unchecked box low-contrast and keeps a checked box high-contrast', async () => {
      const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
      await userEvent.tab();
      expect(input(el).matches(':focus-visible')).toBe(true);
      expect(color(el)).toBe(tokenColor('--cc-border-low-contrast'));
      await userEvent.keyboard(' ');
      await el.updateComplete;
      expect(color(el)).toBe(tokenColor('--cc-accent-high-contrast'));
    });

    it.each([
      [false, '--cc-border-lowest-contrast'],
      [true, '--cc-accent-lowest-contrast'],
    ])('disabled with checked=%s uses %s and no opacity', async (checked, token) => {
      const el = await render('<cc-checkbox disabled>Remember me</cc-checkbox>');
      el.checked = checked;
      await el.updateComplete;
      expect(color(el)).toBe(tokenColor(token));
      expect(label(el).opacity).toBe('1');
      expect(label(el).color).toBe(tokenColor('--cc-text-disabled'));
      await userEvent.hover(el, { force: true });
      expect(color(el)).toBe(tokenColor(token));
    });

    it('uses the disabled colours inside a disabled fieldset', async () => {
      document.body.innerHTML = '<fieldset disabled><cc-checkbox checked>Remember me</cc-checkbox></fieldset>';
      const el = document.querySelector('cc-checkbox')!;
      await el.updateComplete;
      expect(color(el)).toBe(tokenColor('--cc-accent-lowest-contrast'));
      expect(label(el).color).toBe(tokenColor('--cc-text-disabled'));
    });

    it('keeps the enabled label in text-high-emphasis', async () => {
      document.documentElement.setAttribute('data-cc-theme', 'light');
      try {
        const el = await render('<cc-checkbox>Remember me</cc-checkbox>');
        expect(label(el).color).toBe(tokenColor('--cc-text-high-emphasis'));
        expect(label(el).color).not.toBe(tokenColor('--cc-text-disabled'));
      } finally {
        document.documentElement.removeAttribute('data-cc-theme');
      }
    });
  });

  it.each([
    ['medium', 32, 20],
    ['large', 40, 24],
  ])('size=%s is a %ipx box with a %ipx icon, like Figma', async (size, box, iconSize) => {
    const el = await render(`<cc-checkbox size="${size}"></cc-checkbox>`);
    const rect = el.shadowRoot!.querySelector('.box')!.getBoundingClientRect();
    expect([rect.width, rect.height]).toEqual([box, box]);
    expect(icon(el).getBoundingClientRect().width).toBe(iconSize);
  });

  describe('in a form', () => {
    const form = (checkbox: string) => `<form>${checkbox}</form>`;
    const data = () => new FormData(document.querySelector('form')!);

    it('submits its value only when checked', async () => {
      const el = await render(form('<cc-checkbox name="terms" value="yes">I agree</cc-checkbox>'));
      expect(data().get('terms')).toBeNull();
      el.click();
      await el.updateComplete;
      expect(data().get('terms')).toBe('yes');
    });

    it('is left out of the form data when disabled', async () => {
      await render(form('<cc-checkbox name="terms" checked disabled>I agree</cc-checkbox>'));
      expect(data().get('terms')).toBeNull();
    });

    it('cannot be focused or toggled inside a disabled fieldset', async () => {
      const el = await render(form('<fieldset disabled><cc-checkbox name="terms">I agree</cc-checkbox></fieldset>'));
      const onInput = vi.fn();
      const onChange = vi.fn();
      el.addEventListener('input', onInput);
      el.addEventListener('change', onChange);
      el.click();
      input(el).click();
      await clickLabelText(el, { force: true });
      el.focus();
      await userEvent.keyboard(' ');
      await el.updateComplete;
      expect(input(el).disabled).toBe(true);
      expect(document.activeElement).not.toBe(el);
      expect(el.checked).toBe(false);
      expect(onInput).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
      expect(getComputedStyle(el.shadowRoot!.querySelector('label')!).color).toBe(tokenColor('--cc-text-disabled'));
      expect(getComputedStyle(icon(el)).color).toBe(tokenColor('--cc-border-lowest-contrast'));
    });

    it('follows fieldset changes without changing its own disabled attribute', async () => {
      const el = await render(form('<fieldset><cc-checkbox name="terms" checked>I agree</cc-checkbox></fieldset>'));
      const fieldset = document.querySelector('fieldset')!;
      fieldset.disabled = true;
      await el.updateComplete;
      expect(input(el).disabled).toBe(true);
      expect(data().get('terms')).toBeNull();
      expect(el.hasAttribute('disabled')).toBe(false);
      fieldset.disabled = false;
      await el.updateComplete;
      expect(input(el).disabled).toBe(false);
      expect(data().get('terms')).toBe('on');
      el.click();
      await el.updateComplete;
      expect(el.checked).toBe(false);
    });

    it('keeps an explicitly disabled checkbox disabled when its fieldset is enabled', async () => {
      const el = await render(form('<fieldset disabled><cc-checkbox disabled>I agree</cc-checkbox></fieldset>'));
      document.querySelector('fieldset')!.disabled = false;
      await el.updateComplete;
      el.click();
      expect(input(el).disabled).toBe(true);
      expect(el.checked).toBe(false);
    });

    it.each([false, true])('immediately follows fieldset changes from disabled=%s', async (disabled) => {
      const el = await render(form(`<fieldset ${disabled ? 'disabled' : ''}><cc-checkbox>I agree</cc-checkbox></fieldset>`));
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      document.querySelector('fieldset')!.disabled = !disabled;
      el.click();
      expect(el.checked).toBe(disabled);
      expect(onChange).toHaveBeenCalledTimes(disabled ? 1 : 0);
    });

    it('leaves a checkbox in the first legend of a disabled fieldset enabled', async () => {
      const el = await render(form('<fieldset disabled><legend><cc-checkbox>I agree</cc-checkbox></legend></fieldset>'));
      el.click();
      await el.updateComplete;
      expect(input(el).disabled).toBe(false);
      expect(el.checked).toBe(true);
    });

    it('resets to its initial state', async () => {
      const el = await render(form('<cc-checkbox name="terms" checked>I agree</cc-checkbox>'));
      el.click();
      await el.updateComplete;
      expect(el.checked).toBe(false);
      document.querySelector('form')!.reset();
      await el.updateComplete;
      expect(el.checked).toBe(true);
      expect(data().get('terms')).toBe('on');
    });
  });
});

describe('cc-checkbox form reset', () => {
  it('fires input and change with the initial state, only when the state changed', async () => {
    const el = await render('<form><cc-checkbox checked>Email me</cc-checkbox></form>');
    const events: string[] = [];
    const form = document.querySelector('form')!;
    for (const type of ['input', 'change']) form.addEventListener(type, () => events.push(`${type}:${el.checked}`));
    form.reset();
    expect(events).toEqual([]);
    el.checked = false;
    form.reset();
    expect(events).toEqual(['input:true', 'change:true']);
  });
});
