import { appendFileSync, readFileSync, rmSync } from 'node:fs';
import StyleDictionary from 'style-dictionary';
import config, { defaultSources, modes } from '../style-dictionary.config.mjs';

for (const [name, selector] of Object.entries(modes)) {
  const destination = `modes/${name}.css`;
  const sd = new StyleDictionary({
    ...config,
    include: defaultSources,
    source: [`src/${name}.tokens.json`],
    log: { warnings: 'disabled' },
    platforms: {
      css: {
        ...config.platforms.css,
        files: [
          {
            destination,
            format: 'css/variables',
            filter: (token) => token.isSource,
            options: { selector, outputReferences: true },
          },
        ],
      },
    },
  });
  await sd.buildAllPlatforms();
  appendFileSync('dist/tokens.css', `\n${readFileSync(`dist/${destination}`, 'utf8')}`);
}

// Not a Figma variable: lets components and apps match native controls and scrollbars to the theme.
appendFileSync(
  'dist/tokens.css',
  `\n:root {\n  --cc-color-scheme: dark;\n}\n\n${modes['color-light']} {\n  --cc-color-scheme: light;\n}\n`,
);

// Not Figma variables: Figma stores motion on prototype links. Zero durations turn every transition off.
appendFileSync(
  'dist/tokens.css',
  `
:root {
  --cc-motion-fast: 100ms;
  --cc-motion-base: 150ms;
  --cc-motion-slow: 300ms;
  --cc-motion-ease: ease-out;
  --cc-motion-blur: 2px;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --cc-motion-fast: 0ms;
    --cc-motion-base: 0ms;
    --cc-motion-slow: 0ms;
  }
}
`,
);

rmSync('dist/modes', { recursive: true, force: true });
