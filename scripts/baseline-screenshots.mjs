// Screenshots every `--all-variants` story in a running Storybook into one folder.
// Step 0 of docs/figma-update-workflow.md (the baseline), Step 4 (the sweep), and any time a
// component is added later (`--only <name>` adds just that component to an existing folder).
//
//   npm run storybook -- --no-open          # in one terminal, wait for :6006
//   node scripts/baseline-screenshots.mjs docs/baseline/2026-12-02
//   node scripts/baseline-screenshots.mjs docs/baseline/2026-12-02 --only table,table-header
//
// Each story gives <name>.png (as rendered) and <name>.focus.png (after one Tab, so the focus
// ring is on record; identical to <name>.png when the story has nothing focusable). Hover is
// not captured: check it by hand in the Step 3 visual check.
// Uses the Playwright that the repo's Vitest browser mode already installs
// (npx playwright install chromium). Set STORYBOOK_URL to use another Storybook.

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const args = process.argv.slice(2);
const onlyIndex = args.indexOf('--only');
const only = onlyIndex === -1 ? null : new Set((args[onlyIndex + 1] ?? '').split(',').filter(Boolean));
const outDir = args.find((arg, i) => !arg.startsWith('--') && (onlyIndex === -1 || i !== onlyIndex + 1));
const base = process.env.STORYBOOK_URL ?? 'http://localhost:6006';
if (!outDir || (only && only.size === 0)) {
  console.error('usage: node scripts/baseline-screenshots.mjs <out-dir> [--only <name>[,<name>...]]');
  process.exit(1);
}

let index;
try {
  index = await (await fetch(`${base}/index.json`)).json();
} catch {
  console.error(`No Storybook at ${base}. Start it with: npm run storybook -- --no-open`);
  process.exit(1);
}

const nameOf = (id) => id.replace(/^components-/, '').replace(/--all-variants$/, '');
const stories = Object.values(index.entries).filter(
  (e) => e.type === 'story' && e.id.endsWith('--all-variants') && (!only || only.has(nameOf(e.id))),
);
if (only) {
  const missing = [...only].filter((name) => !stories.some((s) => nameOf(s.id) === name));
  if (missing.length) {
    console.error(`No components-<name>--all-variants story for: ${missing.join(', ')}`);
    process.exit(1);
  }
}
if (!stories.length) {
  console.error('No --all-variants stories found.');
  process.exit(1);
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });

for (const story of stories) {
  const name = nameOf(story.id);
  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true });

  await page.keyboard.press('Tab');
  await page.waitForTimeout(100);
  await page.screenshot({ path: join(outDir, `${name}.focus.png`), fullPage: true });

  console.log(`${story.id} -> ${name}.png, ${name}.focus.png`);
}

await browser.close();
console.log(`${stories.length} stories captured in ${outDir}`);
