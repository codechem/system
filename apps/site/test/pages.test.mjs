import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const files = readdirSync(dist, { recursive: true });
const read = (file) => readFileSync(new URL(file, dist), 'utf8');
const pages = files.filter((file) => file.endsWith('.html')).map((file) => [file, read(file)]);
const { version } = JSON.parse(readFileSync(new URL('../node_modules/@codechem/components/package.json', import.meta.url), 'utf8'));

test('fonts come from the npm package, not from Google', () => {
  for (const [file, html] of pages) assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/, file);
  const css = files.filter((file) => file.endsWith('.css')).map(read).join('') + pages.map(([, html]) => html).join('');
  for (const family of ['Kumbh Sans', 'Material Icons Round']) {
    assert.match(css, new RegExp(`@font-face\\s*{[^}]*font-family:\\s*["']?${family}`), family);
  }
});

test('copy buttons are named after the text they show', () => {
  for (const [file, html] of pages) {
    for (const [, attributes, content] of html.matchAll(/<button([^>]*data-copy=[^>]*)>([\s\S]*?)<\/button>/g)) {
      const shown = content.match(/<code[^>]*>([^<]*)<\/code>/)?.[1];
      if (shown) assert.ok(attributes.match(/aria-label="([^"]*)"/)[1].includes(shown), `${file}: ${shown}`);
    }
  }
});

test('every page has a status region for copy results', () => {
  for (const [file, html] of pages) assert.match(html, /<p[^>]*role="status"[^>]*data-copy-status/, file);
});

test('examples mention no version other than the installed one', () => {
  for (const file of ['index.html', 'components/index.html']) {
    const examples = [...read(file).matchAll(/<cc-list-item[^>]*label="([^"]*)"/g)].map((m) => m[1]).join('\n');
    for (const [found] of examples.matchAll(/\d+\.\d+\.\d+/g)) assert.equal(found, version, file);
  }
});
