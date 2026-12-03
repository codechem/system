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
// default, which needs no attribute. Theme (data-cc-theme) and Brand (data-cc-brand) are left
// out until the components support them (Step 3 of docs/figma-update-workflow.md): today
// several components are built for Dark only and use the fixed --cc-accent-light.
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

// MDX docs pages render no story, so decorators never run there; follow the toolbar directly.
const channel = addons.getChannel();
channel.on('setGlobals', ({ globals }) => applyModes(globals));
channel.on('globalsUpdated', ({ globals }) => applyModes(globals));

const preview: Preview = {
  globalTypes: Object.fromEntries(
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
  initialGlobals: Object.fromEntries(Object.entries(modes).map(([key, mode]) => [key, mode.values[0]])),
  decorators: [
    (story, { globals }) => {
      applyModes(globals);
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
          ['Tokens', 'Icons'],
          'Components',
        ],
      },
    },
  },
};

export default preview;
