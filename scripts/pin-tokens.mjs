import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

export function tokensPeerRange(published) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(published ?? '');
  if (!match) throw new Error(`Expected a stable tokens version, got "${published}"`);
  const [, major, minor] = match;
  return major === '0' && minor === '0' ? `>=${published} <0.1.0` : `^${published}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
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
    const range = tokensPeerRange(published);
    const file = 'packages/components/package.json';
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    pkg.peerDependencies['@codechem/tokens'] = range;
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
    console.log(`@codechem/tokens peer range set to ${range}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
