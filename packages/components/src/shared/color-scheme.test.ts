import { afterEach, describe, expect, it } from 'vitest';
import '../index.js';

const root = document.documentElement;

afterEach(() => {
  root.removeAttribute('data-cc-theme');
  document.body.innerHTML = '';
});

describe('color-scheme', () => {
  it.each(['cc-text-input', 'cc-textarea', 'cc-number-input-stepper', 'cc-search-bar', 'cc-calendar', 'cc-table', 'cc-dialog'])(
    '%s matches the theme, so native controls and scrollbars do too',
    (tag) => {
      document.body.innerHTML = `<${tag}></${tag}>`;
      const el = document.querySelector(tag)!;
      expect(getComputedStyle(el).colorScheme).toBe('dark');
      root.dataset.ccTheme = 'light';
      expect(getComputedStyle(el).colorScheme).toBe('light');
    },
  );

  it('leaves the page itself to the app', () => {
    expect(getComputedStyle(root).colorScheme).toBe('normal');
  });
});
