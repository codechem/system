import { readdirSync } from 'node:fs';

const resolveFigma = (node, path = []) => {
  if (node && typeof node === 'object' && '$value' in node) {
    const alias = node.$extensions?.['com.figma.aliasData']?.targetVariableName;
    if (alias) node.$value = `{${alias.split('/').join('.')}}`;
    else if (node.$value?.hex) {
      const { components, alpha, hex } = node.$value;
      node.$value = alpha < 1
        ? `rgba(${components.map((c) => Math.round(c * 255)).join(', ')}, ${+alpha.toFixed(2)})`
        : hex.toLowerCase();
    }
    const scopes = node.$extensions?.['com.figma.scopes'] ?? [];
    if (scopes.includes('OPACITY') && typeof node.$value === 'number') {
      node.$value = node.$value / 100;
      return;
    }
    if (node.$type === 'number' && !path.includes('Font Weight')) {
      node.$type = 'dimension';
      if (typeof node.$value === 'number') node.$value = `${node.$value}px`;
    }
    const isFontFamily = path[0] === 'Typeface' || (path.length === 1 && path[0] === 'font-family');
    const isReference = typeof node.$value === 'string' && node.$value.startsWith('{');
    if (isFontFamily && !isReference) node.$value = `'${node.$value}', sans-serif`;
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) delete node[key];
    else resolveFigma(child, [...path, key]);
  }
};

// Figma collections with more than one mode export one file per mode. The default mode of each
// is built into :root; every other mode is built as overrides under its own :root selector
// (scripts/build-modes.mjs), so it applies when the attribute is set on <html>.
export const modes = {
  'color-light': ":root[data-cc-theme='light']",
  'theme-colors-blue': ":root[data-cc-brand='blue']",
  'theme-colors-teal': ":root[data-cc-brand='teal']",
  'theme-colors-purple': ":root[data-cc-brand='purple']",
  'theme-colors-pink': ":root[data-cc-brand='pink']",
  'radius-style-sharp': ":root[data-cc-radius='sharp']",
  'radius-style-round': ":root[data-cc-radius='round']",
  'typography-style-geist': ":root[data-cc-font='geist']",
  'typography-style-ibm-plex-sans': ":root[data-cc-font='ibm-plex-sans']",
  'typography-style-inter': ":root[data-cc-font='inter']",
  'typography-style-manrope': ":root[data-cc-font='manrope']",
  'typography-style-outfit': ":root[data-cc-font='outfit']",
  'typography-style-quicksand': ":root[data-cc-font='quicksand']",
};

const notBuilt = ['typography-mobile', ...Object.keys(modes)];

// Tokens renamed in Figma keep their old name for one release (aliases/deprecated.tokens.json).
export const defaultSources = [
  ...readdirSync('src')
    .filter((f) => f.endsWith('.tokens.json') && !notBuilt.includes(f.replace('.tokens.json', '')))
    .map((f) => `src/${f}`),
  'aliases/deprecated.tokens.json',
];

export const preprocessor = {
  'figma-export': (dictionary) => {
    resolveFigma(dictionary);
    return dictionary;
  },
};

export default {
  source: defaultSources,
  hooks: { preprocessors: preprocessor },
  preprocessors: ['figma-export'],
  platforms: {
    css: {
      transformGroup: 'css',
      prefix: 'cc',
      buildPath: 'dist/',
      files: [
        {
          destination: 'tokens.css',
          format: 'css/variables',
          options: { outputReferences: true },
        },
      ],
    },
  },
};
