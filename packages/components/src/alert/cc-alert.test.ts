import { afterEach, describe, expect, it } from 'vitest';
import '@codechem/tokens/tokens.css';
import './cc-alert.js';
import type { CcAlert } from './cc-alert.js';

async function render(markup: string) {
  document.body.innerHTML = markup;
  const el = document.querySelector('cc-alert') as CcAlert;
  await el.updateComplete;
  return el;
}

const $ = (el: CcAlert, sel: string) => el.shadowRoot!.querySelector<HTMLElement>(sel);

const probe = (prop: 'color' | 'borderTopLeftRadius', value: string) => {
  const div = document.createElement('div');
  div.style[prop] = value;
  document.body.append(div);
  const out = getComputedStyle(div)[prop];
  div.remove();
  return out;
};
const tokenColor = (token: string) => probe('color', `var(${token})`);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('cc-alert', () => {
  it('defaults to subtle info, not dismissible', async () => {
    const el = await render('<cc-alert>Saved</cc-alert>');
    expect(el.getAttribute('status')).toBe('info');
    expect(el.getAttribute('variant')).toBe('subtle');
    expect($(el, '.close')).toBeNull();
  });

  it.each([
    ['error', 'alert'],
    ['warning', 'alert'],
    ['info', 'status'],
    ['success', 'status'],
  ])('status=%s uses role=%s', async (status, role) => {
    const el = await render(`<cc-alert status="${status}">Text</cc-alert>`);
    expect($(el, '.base')!.getAttribute('role')).toBe(role);
  });

  it('close button hides the alert and fires cc-close', async () => {
    const el = await render('<cc-alert dismissible>Text</cc-alert>');
    let fired = false;
    el.addEventListener('cc-close', () => (fired = true));
    $(el, '.close')!.click();
    expect(fired).toBe(true);
    expect(el.hidden).toBe(true);
    expect(getComputedStyle(el).display).toBe('none');
  });

  it('preventDefault on cc-close keeps the alert visible', async () => {
    const el = await render('<cc-alert dismissible>Text</cc-alert>');
    el.addEventListener('cc-close', (e) => e.preventDefault());
    $(el, '.close')!.click();
    expect(el.hidden).toBe(false);
  });

  it('hides icon ligature names from assistive tech', async () => {
    const el = await render('<cc-alert dismissible>Text</cc-alert>');
    const icons = [...el.shadowRoot!.querySelectorAll('.material-icon')];
    expect(icons).toHaveLength(2);
    for (const icon of icons) expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('close button has an accessible name', async () => {
    const el = await render('<cc-alert dismissible close-label="Dismiss alert">Text</cc-alert>');
    expect($(el, '.close')!.getAttribute('aria-label')).toBe('Dismiss alert');
  });

  it('hides the description row when empty', async () => {
    const el = await render('<cc-alert><span slot="title">Only title</span></cc-alert>');
    expect($(el, '.description')!.hidden).toBe(true);
  });

  describe('colours, as bound in Figma', () => {
    const statuses = [
      ['error', 'high-contrast'],
      ['warning', 'highest-contrast'],
      ['info', 'high-contrast'],
      ['success', 'high-contrast'],
    ] as const;

    it.each(statuses)('subtle %s: low-contrast background, highest-contrast text, %s icon, main top bar', async (status, icon) => {
      const el = await render(`<cc-alert status="${status}" dismissible><span slot="title">Title</span>Text</cc-alert>`);
      const base = getComputedStyle($(el, '.base')!);
      expect(base.backgroundColor).toBe(tokenColor(`--cc-alert-${status}-low-contrast`));
      expect(base.color).toBe(tokenColor(`--cc-alert-${status}-highest-contrast`));
      expect(base.boxShadow).toContain(tokenColor(`--cc-alert-${status}-main`));
      expect(getComputedStyle($(el, '.icon')!).color).toBe(tokenColor(`--cc-alert-${status}-${icon}`));
      expect(getComputedStyle($(el, '.close')!).color).toBe(tokenColor(`--cc-alert-${status}-highest-contrast`));
    });

    it.each(statuses)('solid %s: main background, contrast text and icon', async (status) => {
      const el = await render(`<cc-alert status="${status}" variant="solid" dismissible><span slot="title">Title</span>Text</cc-alert>`);
      const base = getComputedStyle($(el, '.base')!);
      expect(base.backgroundColor).toBe(tokenColor(`--cc-alert-${status}-main`));
      expect(base.color).toBe(tokenColor(`--cc-alert-${status}-contrast`));
      expect(getComputedStyle($(el, '.icon')!).color).toBe(tokenColor(`--cc-alert-${status}-contrast`));
    });

    it('subtle text stays readable in the Light theme', async () => {
      document.documentElement.setAttribute('data-cc-theme', 'light');
      try {
        const el = await render('<cc-alert status="error"><span slot="title">Title</span>Text</cc-alert>');
        const base = getComputedStyle($(el, '.base')!);
        expect(base.color).toBe(tokenColor('--cc-alert-error-highest-contrast'));
        expect(base.color).not.toBe(tokenColor('--cc-text-constant-white'));
      } finally {
        document.documentElement.removeAttribute('data-cc-theme');
      }
    });
  });

  it('uses radius-lg for the container and keeps radius on the close button', async () => {
    // Under the default Soft style both are 8px; Round tells them apart (20px vs 999px).
    document.documentElement.setAttribute('data-cc-radius', 'round');
    try {
      const el = await render('<cc-alert dismissible>Text</cc-alert>');
      expect(getComputedStyle($(el, '.base')!).borderTopLeftRadius).toBe('20px');
      expect(getComputedStyle($(el, '.close')!).borderTopLeftRadius).toBe(probe('borderTopLeftRadius', 'var(--cc-radius)'));
    } finally {
      document.documentElement.removeAttribute('data-cc-radius');
    }
  });

  it('is 92px tall with title, action, close and description, like Figma', async () => {
    const el = await render(`<cc-alert status="error" dismissible style="width: 400px">
      <span slot="title">Title</span><button slot="action">ACTION</button>Alert description goes here.
    </cc-alert>`);
    await document.fonts.ready;
    expect(el.getBoundingClientRect().height).toBe(92);
  });
});
