import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const pattern = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([^()\s]+\))?(!)?: [^\s].*$/u;

export function titleErrors(title, body) {
  const match = /[\r\n]/u.test(title) ? null : pattern.exec(title);
  if (!match) {
    return [
      'PR title must use Conventional Commits: type(scope): description\n' +
        'Examples: feat: add calendar; fix(button): preserve focus; feat!: remove deprecated API\n' +
        'Allowed types: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert',
    ];
  }
  if (match[3] && !/^BREAKING[ -]CHANGE:[ \t]*\S/m.test(body ?? '')) {
    return ['A breaking PR ("!") must tell people how to upgrade. Add a line to the description: BREAKING CHANGE: <what to change>'];
  }
  return [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pull_request: { title, body } } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  for (const error of titleErrors(title, body)) {
    console.error(error);
    process.exitCode = 1;
  }
}
