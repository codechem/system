import { readFileSync } from 'node:fs';

export const version: string = JSON.parse(
  readFileSync('node_modules/@codechem/components/package.json', 'utf8'),
).version;

export const storybook: string =
  import.meta.env.PUBLIC_STORYBOOK_URL || 'https://storybook.system.codechem.dev/';

export const pages = [
  { label: 'Getting started', href: '/getting-started/' },
  { label: 'Components', href: '/components/' },
  { label: 'Theming', href: '/theming/' },
];

export const external = [
  ...(storybook ? [{ label: 'Storybook', href: storybook }] : []),
  { label: 'GitHub', href: 'https://github.com/codechem/system' },
  { label: 'npm', href: 'https://www.npmjs.com/package/@codechem/components' },
];

const tokensCss = readFileSync('node_modules/@codechem/tokens/dist/tokens.css', 'utf8');
const tokenBlock = (selector: string): string[] => {
  const start = tokensCss.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`${selector} is missing from @codechem/tokens`);
  return tokensCss.slice(start, tokensCss.indexOf('\n}', start)).match(/--cc-[\w-]+:[^;]+;/g) ?? [];
};
export const lightPreview: string = [
  ...tokenBlock(':root').filter((declaration) => declaration.includes('var(')),
  ...tokenBlock(":root[data-cc-theme='light']"),
].join('');
