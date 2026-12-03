import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '@codechem/tokens/tokens.css';
import './cc-table-header.js';
import type { CcTableHeader } from './cc-table-header.js';

async function render(markup: string) {
  document.body.innerHTML = markup;
  const el = document.querySelector('cc-table-header') as CcTableHeader;
  await el.updateComplete;
  await document.fonts.ready;
  return el;
}

const inTable = (header: string, layout = 'auto') =>
  `<table style="table-layout: ${layout}; width: 180px; border-collapse: collapse"><thead><tr><th scope="col" style="width: 180px; padding: 0">${header}</th></tr></thead><tbody><tr><td>John Doe</td></tr></tbody></table>`;

const button = (el: CcTableHeader) => el.shadowRoot!.querySelector('button')!;
const header = (el: CcTableHeader) => el.shadowRoot!.querySelector<HTMLElement>('.header')!;
const icon = (el: CcTableHeader) => el.shadowRoot!.querySelector('.material-icon');

const tokenColor = (token: string) => {
  const probe = document.createElement('div');
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('cc-table-header', () => {
  it('defaults to an enabled unsorted header without an icon', async () => {
    const el = await render('<cc-table-header>Name</cc-table-header>');
    expect(el.sort).toBe('none');
    expect(el.disabled).toBe(false);
    expect(el.getAttribute('sort')).toBe('none');
    expect(icon(el)).toBeNull();
  });

  it.each([
    ['ascending', 'arrow_upward'],
    ['descending', 'arrow_downward'],
  ])('shows the %s arrow at 24px', async (sort, name) => {
    const el = await render(`<cc-table-header sort="${sort}">Name</cc-table-header>`);
    expect(icon(el)!.textContent).toBe(name);
    expect(icon(el)!.getAttribute('aria-hidden')).toBe('true');
    expect(icon(el)!.getBoundingClientRect().width).toBeCloseTo(24, 0);
  });

  it('exposes a button named by the column name only', async () => {
    await render(inTable('<cc-table-header sort="ascending">Name</cc-table-header>'));
    await expect.element(page.getByRole('button', { name: 'Name', exact: true })).toBeInTheDocument();
  });

  it('forwards aria-label to the inner button', async () => {
    const el = await render(inTable('<cc-table-header aria-label="Sort by name">Name</cc-table-header>'));
    expect(button(el).getAttribute('aria-label')).toBe('Sort by name');
    await expect.element(page.getByRole('button', { name: 'Sort by name', exact: true })).toBeInTheDocument();
  });

  it('cycles none → ascending → descending → none on click and fires change', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    const seen: string[] = [];
    el.addEventListener('change', () => seen.push(el.sort));
    await userEvent.click(el);
    await userEvent.click(el);
    await userEvent.click(el);
    await userEvent.click(el);
    expect(seen).toEqual(['ascending', 'descending', 'none', 'ascending']);
    expect(el.shadowRoot!.querySelector('.material-icon')?.textContent).toBe('arrow_upward');
  });

  it('hides the arrow and clears aria-sort when a third click returns to unsorted', async () => {
    const el = await render(inTable('<cc-table-header sort="descending">Name</cc-table-header>'));
    await userEvent.click(el);
    await expect.poll(() => el.parentElement!.hasAttribute('aria-sort')).toBe(false);
    expect(el.sort).toBe('none');
    expect(el.shadowRoot!.querySelector('.material-icon')).toBeNull();
  });

  it('bubbles change to the table', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    const onChange = vi.fn();
    document.querySelector('table')!.addEventListener('change', onChange);
    await userEvent.click(el);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('does not fire change when sort is set programmatically', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.sort = 'descending';
    await el.updateComplete;
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps aria-sort on the parent th in sync', async () => {
    const el = await render(inTable('<cc-table-header sort="ascending">Name</cc-table-header>'));
    const th = el.parentElement!;
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    el.sort = 'descending';
    await el.updateComplete;
    expect(th.getAttribute('aria-sort')).toBe('descending');
    el.sort = 'none';
    await el.updateComplete;
    expect(th.hasAttribute('aria-sort')).toBe(false);
  });

  it('clears aria-sort from its cell when removed', async () => {
    const el = await render(inTable('<cc-table-header sort="ascending">Name</cc-table-header>'));
    const th = el.parentElement!;
    el.remove();
    expect(th.hasAttribute('aria-sort')).toBe(false);
  });

  it('moves aria-sort with it to a new cell', async () => {
    document.body.innerHTML =
      '<table><thead><tr><th scope="col" id="a"><cc-table-header sort="descending">Name</cc-table-header></th><th scope="col" id="b"></th></tr></thead></table>';
    const el = document.querySelector('cc-table-header') as CcTableHeader;
    await el.updateComplete;
    const [a, b] = [document.getElementById('a')!, document.getElementById('b')!];
    b.append(el);
    expect(a.hasAttribute('aria-sort')).toBe(false);
    expect(b.getAttribute('aria-sort')).toBe('descending');
  });

  it('reflects the new sort on the element and cell before change fires', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    const seen: (string | null)[][] = [];
    el.addEventListener('change', () =>
      seen.push([el.getAttribute('sort'), el.parentElement!.getAttribute('aria-sort')]),
    );
    await userEvent.click(el);
    await expect.poll(() => seen).toEqual([['ascending', 'ascending']]);
  });

  it('syncs aria-sort on a role="columnheader" parent', async () => {
    const el = await render(
      '<div role="grid"><div role="row"><div role="columnheader"><cc-table-header sort="descending">Name</cc-table-header></div></div></div>',
    );
    expect(el.parentElement!.getAttribute('aria-sort')).toBe('descending');
  });

  it('leaves non-header parents alone', async () => {
    const el = await render('<div><cc-table-header sort="ascending">Name</cc-table-header></div>');
    expect(el.parentElement!.hasAttribute('aria-sort')).toBe(false);
  });

  it('exposes the sort state on the column header', async () => {
    await render(inTable('<cc-table-header sort="ascending">Name</cc-table-header>'));
    const th = page.getByRole('columnheader', { name: 'Name', exact: true });
    await expect.element(th).toHaveAttribute('aria-sort', 'ascending');
  });

  it('activates with Enter and Space', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    el.focus();
    await userEvent.keyboard('{Enter}');
    expect(el.sort).toBe('ascending');
    await userEvent.keyboard(' ');
    expect(el.sort).toBe('descending');
  });

  it('forwards focus() and click() to the inner button', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    el.focus();
    expect(el.shadowRoot!.activeElement).toBe(button(el));
    el.click();
    expect(el.sort).toBe('ascending');
  });

  it('ignores clicks and blocks click listeners when disabled', async () => {
    const el = await render(inTable('<cc-table-header disabled>Name</cc-table-header>'));
    const onClick = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.click();
    await userEvent.click(el);
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(el.sort).toBe('none');
  });

  it('renders a disabled header as a plain label, not a button', async () => {
    const el = await render(inTable('<cc-table-header disabled sort="ascending">Name</cc-table-header>'));
    expect(button(el)).toBeNull();
    expect(page.getByRole('button').elements()).toHaveLength(0);
    await expect.element(page.getByRole('columnheader', { name: 'Name', exact: true })).toBeInTheDocument();
    expect(header(el).getAttribute('part')).toBe('header');
    expect(icon(el)!.textContent).toBe('arrow_upward');
    expect(el.parentElement!.getAttribute('aria-sort')).toBe('ascending');
  });

  it('keeps a disabled header at full strength with the same label style and box', async () => {
    const el = await render(inTable('<cc-table-header disabled>Name</cc-table-header>'));
    const style = getComputedStyle(header(el));
    expect(style.opacity).toBe('1');
    expect(style.cursor).toBe('auto');
    expect(style.color).toBe(tokenColor('--cc-text-high-emphasis'));
    expect(style.fontSize).toBe('16px');
    expect(style.fontWeight).toBe('600');
    expect(style.paddingLeft).toBe('8px');
    expect(header(el).getBoundingClientRect().height).toBeCloseTo(40, 0);
  });

  it('leaves a disabled header out of the tab order', async () => {
    await render(inTable('<cc-table-header disabled>Name</cc-table-header>'));
    await userEvent.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it('uses high-emphasis 16px semibold label text', async () => {
    const el = await render('<cc-table-header>Name</cc-table-header>');
    const style = getComputedStyle(button(el));
    expect(style.color).toBe(tokenColor('--cc-text-high-emphasis'));
    expect(style.fontSize).toBe('16px');
    expect(style.lineHeight).toBe('24px');
    expect(style.fontWeight).toBe('600');
    expect(style.fontVariationSettings).toBe('"YOPQ" 300');
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('matches the Figma box: 40px tall, 8px side padding, 8px gap and 8px radius', async () => {
    const el = await render(inTable('<cc-table-header sort="ascending">Name</cc-table-header>'));
    const style = getComputedStyle(button(el));
    expect(button(el).getBoundingClientRect().height).toBeCloseTo(40, 0);
    expect(button(el).getBoundingClientRect().width).toBeCloseTo(180, 0);
    expect(style.paddingLeft).toBe('8px');
    expect(style.paddingRight).toBe('8px');
    expect(style.columnGap).toBe('8px');
    expect(style.borderTopLeftRadius).toBe('8px');
  });

  it('truncates a long column name in a fixed-width column and keeps the arrow visible', async () => {
    const el = await render(
      inTable('<cc-table-header sort="ascending">A very long column name that does not fit</cc-table-header>', 'fixed'),
    );
    const label = el.shadowRoot!.querySelector('.label')!;
    expect(button(el).getBoundingClientRect().width).toBeCloseTo(180, 0);
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(getComputedStyle(label).textOverflow).toBe('ellipsis');
    expect(icon(el)!.getBoundingClientRect().width).toBeCloseTo(24, 0);
    expect(icon(el)!.getBoundingClientRect().right).toBeLessThanOrEqual(button(el).getBoundingClientRect().right);
  });

  it('fills with the transparent highlight on hover, but not when disabled', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    await userEvent.hover(el);
    expect(getComputedStyle(button(el)).backgroundColor).toBe(
      tokenColor('--cc-surface-surface-highlight-transparent'),
    );
    await userEvent.unhover(document.body);

    const disabled = await render(inTable('<cc-table-header disabled>Name</cc-table-header>'));
    await userEvent.hover(disabled);
    expect(getComputedStyle(header(disabled)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await userEvent.unhover(document.body);
  });

  it('has no pressed fill when disabled', async () => {
    const el = await render(inTable('<cc-table-header disabled>Name</cc-table-header>'));
    await userEvent.pointer([{ keys: '[MouseLeft>]', target: el }]);
    expect(getComputedStyle(header(el)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await userEvent.pointer([{ keys: '[/MouseLeft]' }]);
  });

  it('fills with surface-0 while pressed', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    await userEvent.pointer([{ keys: '[MouseLeft>]', target: el }]);
    expect(getComputedStyle(button(el)).backgroundColor).toBe(tokenColor('--cc-surface-surface-0'));
    await userEvent.pointer([{ keys: '[/MouseLeft]' }]);
  });

  it('shows the focus ring when focused from the keyboard', async () => {
    const el = await render(inTable('<cc-table-header>Name</cc-table-header>'));
    await userEvent.tab();
    expect(document.activeElement).toBe(el);
    const style = getComputedStyle(button(el));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineColor).toBe(tokenColor('--cc-border-focus'));
  });

  it('hides the host with the hidden attribute', async () => {
    const el = await render('<cc-table-header hidden>Name</cc-table-header>');
    expect(getComputedStyle(el).display).toBe('none');
  });
});
