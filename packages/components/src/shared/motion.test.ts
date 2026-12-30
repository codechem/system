import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../index.js';

type LitEl = HTMLElement & { updateComplete: Promise<unknown> };

const root = document.documentElement;
const speeds = ['--cc-motion-fast', '--cc-motion-base', '--cc-motion-slow'];

async function render<T extends LitEl>(markup: string) {
  document.body.innerHTML = markup;
  const el = document.body.firstElementChild as T;
  await el.updateComplete;
  await document.fonts.ready;
  await settled(el);
  return el;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const animations = (el: Element) => [...el.getAnimations(), ...el.shadowRoot!.getAnimations()];

async function settled(el: Element) {
  await nextFrame();
  await Promise.allSettled(animations(el).map((animation) => animation.finished));
}

const transitions = (el: Element) =>
  animations(el)
    .filter((animation) => animation instanceof CSSTransition)
    .map((animation) => animation.transitionProperty);

const part = (el: Element, selector: string) => el.shadowRoot!.querySelector<HTMLElement>(selector)!;

afterEach(async () => {
  document.body.innerHTML = '';
  speeds.forEach((name) => root.style.removeProperty(name));
  await userEvent.unhover(document.body);
});

describe('reduced motion', () => {
  it('sets every duration to zero', () => {
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    for (const name of speeds) expect(parseFloat(getComputedStyle(root).getPropertyValue(name))).toBe(0);
  });

  it('closes a dialog at once', async () => {
    const el = await render<HTMLElementTagNameMap['cc-dialog']>('<cc-dialog heading="Title" open></cc-dialog>');
    el.open = false;
    await el.updateComplete;
    expect(getComputedStyle(part(el, 'dialog')).display).toBe('none');
  });

  it('opens an accordion at once', async () => {
    const el = await render('<cc-accordion heading="Title"><p style="height: 80px">Text</p></cc-accordion>');
    const closed = el.offsetHeight;
    part(el, 'summary').click();
    await nextFrame();
    expect(el.offsetHeight).toBeGreaterThan(closed + 80);
  });
});

describe('motion', () => {
  beforeEach(() => speeds.forEach((name) => root.style.setProperty(name, '200ms')));

  it.each([
    ['cc-button', '<cc-button>Save</cc-button>', 'background-color'],
    ['cc-tab', '<cc-tab>Tab</cc-tab>', 'background-color'],
    ['cc-chip', '<cc-chip>Chip</cc-chip>', 'background-color'],
    ['cc-chip selected', '<cc-chip selected>Chip</cc-chip>', 'box-shadow'],
    ['cc-link', '<cc-link href="#">Link</cc-link>', 'opacity'],
    ['cc-list-item', '<cc-list-item label="Item"></cc-list-item>', 'background-color'],
    ['cc-text-input', '<cc-text-input label="Name"></cc-text-input>', 'box-shadow'],
    ['cc-search-bar', '<cc-search-bar aria-label="Search"></cc-search-bar>', 'background-color'],
  ])('%s fades on hover', async (_tag, markup, property) => {
    const el = await render(markup);
    await userEvent.hover(part(el, '.field, .row, .chip, button, a'));
    await vi.waitFor(() => expect(transitions(el)).toContain(property), { interval: 5 });
  });

  it.each([
    ['cc-checkbox', '<cc-checkbox>Label</cc-checkbox>'],
    ['cc-radio', '<cc-radio>Label</cc-radio>'],
  ])('%s blurs from one icon into the other', async (_tag, markup) => {
    const el = await render<LitEl & { checked: boolean }>(markup);
    const on = getComputedStyle(part(el, '.on'));
    const off = getComputedStyle(part(el, '.off'));
    expect([on.opacity, off.opacity, off.filter]).toEqual(['0', '1', 'none']);

    el.checked = true;
    await el.updateComplete;
    expect(transitions(el).filter((name) => name === 'filter')).toHaveLength(2);
    expect(transitions(el).filter((name) => name === 'opacity')).toHaveLength(2);

    await settled(el);
    expect([on.opacity, on.filter, off.opacity]).toEqual(['1', 'none', '0']);
  });

  it('blurs the icons by the motion token', async () => {
    const el = await render('<cc-checkbox style="--cc-motion-blur: 5px">Label</cc-checkbox>');
    expect(getComputedStyle(part(el, '.on')).filter).toBe('blur(5px)');
  });

  it('slides the switch thumb', async () => {
    const el = await render<HTMLElementTagNameMap['cc-switch']>('<cc-switch>Label</cc-switch>');
    const left = () => part(el, '.thumb').getBoundingClientRect().left;
    const start = left();
    el.checked = true;
    await el.updateComplete;
    expect(left()).toBeCloseTo(start, 0);
    await settled(el);
    expect(left()).toBeGreaterThan(start + 8);
  });

  it('grows the accordion and clips it only while it moves', async () => {
    const el = await render('<cc-accordion heading="Title"><p style="height: 80px">Text</p></cc-accordion>');
    const overflow = () => getComputedStyle(part(el, '.content')).overflowY;
    const closed = el.offsetHeight;
    part(el, 'summary').click();
    await nextFrame();
    expect(el.offsetHeight).toBeLessThan(closed + 80);
    expect(overflow()).toBe('clip');
    await settled(el);
    expect(el.offsetHeight).toBeGreaterThan(closed + 80);
    expect(overflow()).toBe('visible');
  });

  it('keeps a closing dialog on screen until it has faded, without blocking the page', async () => {
    const el = await render<HTMLElementTagNameMap['cc-dialog']>('<cc-dialog heading="Title"></cc-dialog>');
    el.open = true;
    await el.updateComplete;
    await settled(el);
    const style = getComputedStyle(part(el, 'dialog'));
    expect(style.opacity).toBe('1');
    el.open = false;
    await el.updateComplete;
    expect(style.display).toBe('block');
    expect(style.pointerEvents).toBe('none');
    await settled(el);
    expect(style.display).toBe('none');
  });

  it('keeps the drawer labels on one line while it expands', async () => {
    const el = await render<HTMLElementTagNameMap['cc-navigation-drawer']>('<cc-navigation-drawer></cc-navigation-drawer>');
    const height = part(el, '.collapse').offsetHeight;
    el.collapsed = true;
    await el.updateComplete;
    await settled(el);
    expect(el.offsetWidth).toBe(64);
    el.collapsed = false;
    await el.updateComplete;
    await nextFrame();
    expect(el.offsetWidth).toBeLessThan(256);
    expect(part(el, '.collapse').offsetHeight).toBe(height);
    await settled(el);
    expect(el.offsetWidth).toBe(256);
  });
});
