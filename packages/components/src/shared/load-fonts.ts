const key = Symbol.for('@codechem/fonts/loaded');
const global = globalThis as unknown as Record<symbol, boolean>;

const isRegistered = (family: string) =>
  [...document.fonts].some((face) => face.family.replace(/["']/g, '') === family);

/**
 * Registers a font face unless one with the same family already exists, for example from
 * `@codechem/components/fonts.css`. If the file fails to load (a bundler moved this module away
 * from `../fonts/`), the face is removed again so the browser falls back to any other face.
 * @internal
 */
export function registerFont(family: string, url: string, descriptors: FontFaceDescriptors) {
  if (isRegistered(family)) return undefined;
  const face = new FontFace(family, `url("${url}") format("woff2")`, descriptors);
  document.fonts.add(face);
  face.loaded.catch(() => document.fonts.delete(face));
  return face;
}

if (typeof document !== 'undefined' && !global[key]) {
  global[key] = true;
  const fontUrl = (file: string) => new URL(`../fonts/${file}`, import.meta.url).href;
  registerFont('Kumbh Sans', fontUrl('kumbh-sans.woff2'), { style: 'normal', weight: '100 900', display: 'swap' });
  registerFont('Material Icons Round', fontUrl('material-icons-round.woff2'), {
    style: 'normal',
    weight: '400',
    display: 'block',
  });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    .material-icons-round {
      display: inline-block;
      font-family: 'Material Icons Round';
      font-weight: normal;
      font-style: normal;
      font-size: 24px;
      line-height: 1;
      letter-spacing: normal;
      text-transform: none;
      white-space: nowrap;
      direction: ltr;
      font-feature-settings: 'liga';
      -webkit-font-smoothing: antialiased;
    }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}
