const key = Symbol.for('@codechem/font-modes/loaded');
const global = globalThis as unknown as Record<symbol, boolean>;

/** @internal */
export const fontModes: Record<string, { family: string; weights: number[] }> = {
  geist: { family: 'Geist', weights: [400, 500, 600, 700, 800] },
  'ibm-plex-sans': { family: 'IBM Plex Sans', weights: [400, 500, 600, 700] },
  inter: { family: 'Inter', weights: [400, 500, 600, 700, 800] },
  manrope: { family: 'Manrope', weights: [400, 500, 600, 700, 800] },
  outfit: { family: 'Outfit', weights: [400, 500, 600, 700, 800] },
  quicksand: { family: 'Quicksand', weights: [400, 500, 600, 700] },
};

/** @internal */
export const googleFontsUrl = ({ family, weights }: { family: string; weights: number[] }) =>
  `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weights.join(';')}&display=swap`;

/** @internal */
export function loadFontMode(mode: string | null) {
  if (!mode || !Object.hasOwn(fontModes, mode)) return;
  const font = fontModes[mode];
  if (document.head.querySelector(`link[data-cc-font="${mode}"]`)) return;
  const family = font.family.toLowerCase();
  const hasFace = [...document.fonts].some((face) => face.status !== 'error' && face.family.replace(/["']/g, '').toLowerCase() === family);
  if (hasFace) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = googleFontsUrl(font);
  link.dataset.ccFont = mode;
  document.head.append(link);
}

if (typeof document !== 'undefined' && !global[key]) {
  global[key] = true;
  const root = document.documentElement;
  loadFontMode(root.getAttribute('data-cc-font'));
  new MutationObserver(() => loadFontMode(root.getAttribute('data-cc-font'))).observe(root, {
    attributes: true,
    attributeFilter: ['data-cc-font'],
  });
}
