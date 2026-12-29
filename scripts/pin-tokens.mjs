import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isBreakingBump } from './check-token-breaking.mjs';

const parts = (version) => version.split(/[-+]/)[0].split('.').map(Number);

export function inCaretRange(range, version) {
  const [a, b, c] = parts(range.replace(/^\^/, ''));
  const [x, y, z] = parts(version);
  if (x !== a) return false;
  if (a > 0) return y > b || (y === b && z >= c);
  if (y !== b) return false;
  return b > 0 ? z >= c : z === c;
}

// Apps that list both packages get ERESOLVE when components moves to tokens its last release did not accept.
export function checkPeerBump({ previous, next, tokens }) {
  if (!previous.range?.startsWith('^') || inCaretRange(previous.range, tokens) || isBreakingBump(previous.version, next)) return;
  throw new Error(
    `components ${previous.version} accepts @codechem/tokens ${previous.range}, which excludes ${tokens}, ` +
      `so ${next} must be a breaking bump.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

  try {
    const published = run('npm', 'view', '@codechem/tokens', 'version');
    let lastTag;
    try {
      lastTag = run('git', 'describe', '--tags', '--abbrev=0', '--match', 'tokens-v*');
    } catch {
    }
    if (lastTag) {
      try {
        run('git', 'diff', '--quiet', lastTag, 'HEAD', '--', 'packages/tokens');
      } catch {
        throw new Error(`packages/tokens changed since ${lastTag}; release tokens first.`);
      }
    }
    const file = 'packages/components/package.json';
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    // Some npm versions wrap the result in an array.
    const [last] = [JSON.parse(run('npm', 'view', '@codechem/components', 'version', 'peerDependencies', '--json'))].flat();
    checkPeerBump({
      previous: { version: last.version, range: last.peerDependencies?.['@codechem/tokens'] },
      next: pkg.version,
      tokens: published,
    });
    pkg.peerDependencies['@codechem/tokens'] = `^${published}`;
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
    console.log(`@codechem/tokens peer range set to ^${published}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
