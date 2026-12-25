import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accentTokens, accents, brandTokens } from '../src/accents.ts';

const css = readFileSync(new URL('../node_modules/@codechem/tokens/dist/tokens.css', import.meta.url), 'utf8');
const defined = (prefix) => new Set(css.match(new RegExp(`${prefix}[\\w-]+(?=\\s*:)`, 'g')));
const hex = (name) => {
  let value = `var(${name})`;
  while (value.startsWith('var(')) value = css.match(new RegExp(`${value.slice(4, -1)}:\\s*([^;]+);`))[1].trim();
  return value;
};
const luminance = (color) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const block = (selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, selector);
  return css.slice(start, css.indexOf('\n}', start));
};
const declarations = (text) => new Map([...text.matchAll(/(--cc-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const pageSwatches = (page) =>
  [...readFileSync(new URL(`../dist/${page}`, import.meta.url), 'utf8').matchAll(/data-palette="([^"]+)"/g)].map((m) => m[1]);

test('both colour pickers offer every accent', () => {
  const palettes = accents.map((a) => a.palette);
  assert.deepEqual(pageSwatches('index.html'), palettes);
  assert.deepEqual(pageSwatches('theming/index.html'), palettes);
});

test('the picker sets every accent token, in both themes', () => {
  // Every accent token, and every other token tokens.css derives from the accent or brand.
  const derived = [...css.matchAll(/(--cc-[\w-]+):\s*var\(--cc-(?:accent|brand)-/g)].map((m) => m[1]).filter((n) => !n.startsWith('--cc-brand-'));
  const expected = [...new Set([...defined('--cc-accent-'), ...derived])].filter((n) => n !== '--cc-accent-contrast').sort();
  for (const accent of accents) {
    for (const theme of ['dark', 'light']) {
      assert.deepEqual(accentTokens(accent, theme).map(([n]) => n).sort(), expected, `${accent.palette}, ${theme}`);
    }
  }
});

test('the copied CSS overrides every brand token', () => {
  for (const accent of accents) {
    const names = brandTokens(accent).map(([n]) => n);
    for (const name of defined('--cc-brand-')) assert.ok(names.includes(name), `${accent.palette}: ${name}`);
  }
});

test('the contrast steps follow tokens.css in both themes', () => {
  const brandOf = (theme) => {
    const accent = declarations(block(theme === 'light' ? ":root[data-cc-theme='light']" : ':root'));
    return (name) => accent.get(name).match(/^var\(--cc-brand-(\w+)\)$/)[1];
  };
  for (const theme of ['dark', 'light']) {
    const brand = brandOf(theme);
    for (const accent of accents) {
      const tokens = new Map(accentTokens(accent, theme));
      const brands = new Map(brandTokens(accent));
      for (const name of ['main', 'highest-contrast', 'high-contrast', 'low-contrast', 'lowest-contrast', 'transparent']) {
        const token = `--cc-accent-${name}`;
        assert.equal(tokens.get(token), brands.get(`--cc-brand-${brand(token)}`), `${accent.palette}, ${theme}: ${token}`);
      }
    }
  }
});

test('the Figma brands use the steps from tokens.css', () => {
  const brands = { green: ':root', blue: ":root[data-cc-brand='blue']", teal: ":root[data-cc-brand='teal']", purple: ":root[data-cc-brand='purple']", pink: ":root[data-cc-brand='pink']" };
  for (const [palette, selector] of Object.entries(brands)) {
    const figma = declarations(block(selector));
    for (const [name, value] of brandTokens(accents.find((a) => a.palette === palette))) {
      if (name.startsWith('--cc-brand-')) assert.equal(value, figma.get(name), `${palette}: ${name}`);
    }
  }
});

test('the scoped example on the Theming page has a tab for each theme', () => {
  const page = readFileSync(new URL('../dist/theming/index.html', import.meta.url), 'utf8');
  const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'");
  const snippet = (theme) => text(page.match(new RegExp(`<pre[^>]*data-tab="${theme}"[\\s\\S]*?</pre>`))[0]);
  assert.match(page, /<div role="tablist" aria-label="Theme" class="tablist" data-tabs="theme"[^>]*>\s*<cc-tab[^>]*data-tab="dark"[^>]*>Dark<\/cc-tab>\s*<cc-tab[^>]*data-tab="light"[^>]*>Light<\/cc-tab>/);
  const purple = accents.find((a) => a.palette === 'purple');
  for (const theme of ['Dark', 'Light']) {
    const css = snippet(theme.toLowerCase());
    for (const [name, value] of accentTokens(purple, theme.toLowerCase())) assert.ok(css.includes(`${name}: ${value};`), `${theme}: ${name}`);
  }
});

test('the Theming lab can preview the Light theme', () => {
  const page = readFileSync(new URL('../dist/theming/index.html', import.meta.url), 'utf8');
  assert.match(page, /role="radiogroup" aria-labelledby="lab-theme" data-theme-control[^>]*>\s*<button[^>]*data-theme="dark"[^>]*>Dark<\/button>\s*<button[^>]*data-theme="light"[^>]*>Light<\/button>/);
  const rule = declarations(page.match(/\[data-preview-theme='light'\] \{([^}]*)\}/)[1]);
  const root = declarations(block(':root'));
  const light = declarations(block(":root[data-cc-theme='light']"));
  for (const [name, value] of light) assert.equal(rule.get(name), value, name);
  for (const [name, value] of root) if (value.includes('var(') && !light.has(name)) assert.equal(rule.get(name), value, name);
  assert.equal(rule.get('--cc-accent-dark'), 'var(--cc-accent-low-contrast)');
});

test('every palette colour the picker uses exists in tokens.css', () => {
  for (const accent of accents) {
    for (const [, value] of [...accentTokens(accent, 'dark'), ...brandTokens(accent)]) {
      const name = value.match(/^var\((--cc-palette-[\w-]+)\)$/)?.[1];
      if (name) assert.match(hex(name), /^(#[0-9a-f]{6}|rgba\()/i, name);
    }
  }
});

test('white button text on each accent is at least 4.5:1', () => {
  for (const accent of accents) {
    const main = new Map(accentTokens(accent, 'dark')).get('--cc-accent-main').slice(4, -1);
    const ratio = contrast(hex('--cc-text-constant-white'), hex(main));
    assert.ok(ratio >= 4.5, `${accent.palette}: ${ratio.toFixed(2)}:1`);
  }
});
