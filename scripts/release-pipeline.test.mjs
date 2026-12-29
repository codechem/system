import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReleaseTarget } from './release-target.mjs';
import { removedTokens, isBreakingBump } from './check-token-breaking.mjs';
import { inCaretRange, checkPeerBump } from './pin-tokens.mjs';
import { titleErrors } from './check-pr-title.mjs';

test('release tag selects package, version and dist-tag', () => {
  assert.deepEqual(parseReleaseTarget('tokens-v1.2.3'), { pkg: 'tokens', version: '1.2.3', distTag: 'latest' });
  assert.deepEqual(parseReleaseTarget('components-v0.1.0-beta.1'), { pkg: 'components', version: '0.1.0-beta.1', distTag: 'next' });
  for (const tag of ['v1.2.3', 'site-v1.2.3', 'tokens-v1.2', 'tokens-v1.2.3\n', undefined]) assert.throws(() => parseReleaseTarget(tag));
});

test('only removed token declarations are reported, not usages or additions', () => {
  const old = ':root{--cc-a: 1; --cc-b: 2; --cc-c: var(--cc-a);}';
  assert.deepEqual(removedTokens(old, ':root{--cc-a: 1; --cc-c: var(--cc-a); --cc-new: 3;}'), ['--cc-b']);
  assert.deepEqual(removedTokens(old, old), []);
});

test('breaking bumps: minor before 1.0.0, major after', () => {
  assert.equal(isBreakingBump('0.3.1', '0.4.0'), true);
  assert.equal(isBreakingBump('0.3.1', '0.3.2'), false);
  assert.equal(isBreakingBump('1.4.0', '1.5.0'), false);
  assert.equal(isBreakingBump('1.4.0', '2.0.0'), true);
});

test('caret ranges follow npm rules below and above 1.0.0', () => {
  assert.equal(inCaretRange('^0.1.1', '0.1.4'), true);
  assert.equal(inCaretRange('^0.1.1', '0.1.0'), false);
  assert.equal(inCaretRange('^0.1.1', '0.2.0'), false);
  assert.equal(inCaretRange('^0.0.7', '0.0.8'), false);
  assert.equal(inCaretRange('^1.0.0', '1.4.0'), true);
  assert.equal(inCaretRange('^1.0.0', '2.0.0'), false);
});

test('components need a breaking bump when their tokens range stops accepting the old tokens', () => {
  const previous = { version: '0.1.2', range: '^0.1.1' };
  assert.throws(() => checkPeerBump({ previous, next: '0.1.3', tokens: '1.0.0' }), /0\.1\.3 must be a breaking bump/);
  assert.doesNotThrow(() => checkPeerBump({ previous, next: '0.2.0', tokens: '1.0.0' }));
  assert.doesNotThrow(() => checkPeerBump({ previous, next: '0.1.3', tokens: '0.1.2' }));
  assert.doesNotThrow(() => checkPeerBump({ previous: { version: '0.1.1', range: undefined }, next: '0.1.2', tokens: '1.0.0' }));
});

test('PR titles are conventional, and breaking ones explain the upgrade', () => {
  assert.deepEqual(titleErrors('feat(button): add a size', ''), []);
  assert.equal(titleErrors('Add a size', '').length, 1);
  assert.equal(titleErrors('feat: add\na size', '').length, 1);
  assert.equal(titleErrors('feat(tokens)!: drop red', 'Drops red.').length, 1);
  assert.equal(titleErrors('feat(tokens)!: drop red', null).length, 1);
  assert.equal(titleErrors('feat(tokens)!: drop red', 'BREAKING CHANGE:').length, 1);
  assert.deepEqual(titleErrors('feat(tokens)!: drop red', 'Drops red.\r\n\r\nBREAKING CHANGE: Use pink instead.'), []);
});

test('shadowRootOptions has an explicit type, so apps on older TypeScript can check the published types', () => {
  const root = new URL('../packages/components/src/', import.meta.url);
  const inferred = readdirSync(root, { recursive: true }).filter(
    (file) => file.endsWith('.ts') && /static shadowRootOptions\s*=/.test(readFileSync(new URL(file, root), 'utf8')),
  );
  assert.deepEqual(inferred, []);
});
