import type { Preview } from '@storybook/web-components-vite';
import { addons } from 'storybook/preview-api';
import { setCustomElementsManifest } from '@storybook/web-components';
import manifest from '@codechem/components/custom-elements.json';
import '@codechem/tokens/tokens.css';
import { MarkdownCode, MarkdownPre } from '../src/docs/CodeBlock';
import '../src/docs/docs.css';
import '@codechem/components/fonts.css';
import '@codechem/components';
import { ComponentDocs } from '../src/docs/ComponentDocs';
import { documentationTheme } from '../src/theme';

setCustomElementsManifest(manifest);

// The @codechem/tokens modes (packages/tokens/README.md, Modes). The first value is the
// default, which needs no attribute. Brand (data-cc-brand) is left out until every component
// is updated (Step 3 of docs/figma-update-workflow.md).
const modes = {
  radius: { title: 'Radius', icon: 'component', values: ['soft', 'sharp', 'round'] },
  font: {
    title: 'Font',
    icon: 'paragraph',
    values: ['kumbh-sans', 'geist', 'ibm-plex-sans', 'inter', 'manrope', 'outfit', 'quicksand'],
  },
} as const;

const applyModes = (globals: Record<string, unknown>) => {
  for (const [key, mode] of Object.entries(modes)) {
    const value = globals[key];
    const attribute = `data-cc-${key}`;
    if (typeof value === 'string' && value !== mode.values[0]) document.documentElement.setAttribute(attribute, value);
    else document.documentElement.removeAttribute(attribute);
  }
};

// Theme only applies to the component canvas (story view). Docs pages stay Dark: they mix
// docs.css, which follows the tokens, with Storybook's own blocks in fixed Dark colours
// (src/theme.ts), so a Light docs page would put light text on light backgrounds.
const themes = ['dark', 'light'] as const;
const applyTheme = (theme: unknown, inStory: boolean) => {
  if (inStory && theme === 'light') document.documentElement.setAttribute('data-cc-theme', 'light');
  else document.documentElement.removeAttribute('data-cc-theme');
};

// MDX docs pages render no story, so decorators never run there; follow the toolbar directly.
const channel = addons.getChannel();
channel.on('setGlobals', ({ globals }) => applyModes(globals));
channel.on('globalsUpdated', ({ globals }) => applyModes(globals));
// Fires before every docs page (MDX and autodocs) renders, so a Light story never leaks into docs.
channel.on('docsPrepared', () => applyTheme(undefined, false));

const preview: Preview = {
  globalTypes: {
    ...Object.fromEntries(
      Object.entries(modes).map(([key, mode]) => [
        key,
        {
          description: `${mode.title} (data-cc-${key} on <html>)`,
          toolbar: {
            title: mode.title,
            icon: mode.icon,
            dynamicTitle: true,
            items: mode.values.map((value, i) => ({ value, title: i === 0 ? `${value} (default)` : value })),
          },
        },
      ]),
    ),
    theme: {
      description: 'Theme of the component canvas (data-cc-theme on <html>). Docs pages stay Dark.',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        dynamicTitle: true,
        items: themes.map((value, i) => ({ value, title: i === 0 ? `${value} (default)` : value })),
      },
    },
  },
  initialGlobals: {
    ...Object.fromEntries(Object.entries(modes).map(([key, mode]) => [key, mode.values[0]])),
    theme: themes[0],
  },
  decorators: [
    (story, { globals, viewMode }) => {
      applyModes(globals);
      applyTheme(globals.theme, viewMode === 'story');
      return story();
    },
  ],
  parameters: {
    backgrounds: { disable: true },
    controls: { expanded: true },
    docs: {
      page: ComponentDocs,
      theme: documentationTheme,
      codePanel: true,
      components: { code: MarkdownCode, pre: MarkdownPre },
    },
    options: {
      storySort: {
        order: [
          'Getting started',
          'Guides',
          ['Framework integration', 'Forms and events', 'Styling and theming'],
          'Foundations',
          ['Tokens', 'Icons', 'Motion'],
          'Components',
        ],
      },
    },
  },
};

export default preview;
