export type Shade = 'lightest' | 'light' | 'main' | 'dark' | 'darkest';
export type Accent = { palette: string; steps: Record<Shade, number>; transparent?: string };

// The palette steps behind each Figma Theme Colors mode (data-cc-brand). Cyan, red, orange
// and yellow have no Figma mode, so they reuse Green's steps.
const steps: Record<Shade, number> = { lightest: 100, light: 400, main: 600, dark: 800, darkest: 900 };
const pastel = { ...steps, light: 300 };

export const accents: Accent[] = [
  { palette: 'green', steps },
  { palette: 'teal', steps },
  // White button text on cyan-600 is 3.9:1; cyan-700 is 5.2:1.
  { palette: 'cyan', steps: { ...steps, main: 700 } },
  { palette: 'blue', steps },
  { palette: 'purple', steps: pastel },
  { palette: 'pink', steps: pastel },
  // Figma names this one red-opacity-60; the others are <palette>-opacity.
  { palette: 'red', steps, transparent: 'red-opacity-60' },
  { palette: 'orange', steps },
  { palette: 'yellow', steps },
];

export const shade = (accent: Accent, name: Shade) => `var(--cc-palette-${accent.palette}-${accent.steps[name]})`;
const transparent = (accent: Accent) => `var(--cc-palette-${accent.transparent ?? `${accent.palette}-opacity`})`;

// tokens.css derives these from the accent on :root. Re-declared on the scoped element, they
// follow its own contrast steps in either theme.
export const derivedTokens: [string, string][] = [
  ['--cc-border-focus', 'var(--cc-accent-high-contrast)'],
  // Deprecated names that Chip, Link and Switch still read in components 0.1.x.
  ['--cc-accent-light', 'var(--cc-accent-high-contrast)'],
  ['--cc-accent-dark', 'var(--cc-accent-low-contrast)'],
  ['--cc-accent-shade', 'var(--cc-accent-lowest-contrast)'],
];

// The semantic accent tokens resolve once, on :root, so a scoped element has to set them
// itself. Light swaps the contrast steps, as tokens.css does.
export function accentTokens(accent: Accent, theme: string | null): [string, string][] {
  const [highest, high, low, lowest]: Shade[] =
    theme === 'light' ? ['darkest', 'dark', 'light', 'lightest'] : ['lightest', 'light', 'dark', 'darkest'];
  return [
    ['--cc-accent-main', shade(accent, 'main')],
    ['--cc-accent-highest-contrast', shade(accent, highest)],
    ['--cc-accent-high-contrast', shade(accent, high)],
    ['--cc-accent-low-contrast', shade(accent, low)],
    ['--cc-accent-lowest-contrast', shade(accent, lowest)],
    ['--cc-accent-transparent', transparent(accent)],
    ...derivedTokens,
  ];
}

// For :root, overriding the brand is enough: tokens.css derives every accent token from it,
// in both themes. Only the deprecated --cc-accent-light is a fixed colour.
export function brandTokens(accent: Accent): [string, string][] {
  return [
    ['--cc-brand-lightest', shade(accent, 'lightest')],
    ['--cc-brand-light', shade(accent, 'light')],
    ['--cc-brand-main', shade(accent, 'main')],
    ['--cc-brand-dark', shade(accent, 'dark')],
    ['--cc-brand-darkest', shade(accent, 'darkest')],
    ['--cc-brand-transparent', transparent(accent)],
    ['--cc-accent-light', 'var(--cc-accent-high-contrast)'],
  ];
}
