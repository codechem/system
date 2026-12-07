import { describe, expect, it } from 'vitest';
import '../fonts/fonts.css';

const iconWidth = (className: string, name: string) => {
  const icon = document.createElement('span');
  icon.className = className;
  icon.textContent = name;
  document.body.append(icon);
  const width = icon.getBoundingClientRect().width;
  icon.remove();
  return width;
};

describe('fonts.css', () => {
  it('registers both fonts without importing any component', async () => {
    expect(customElements.get('cc-button')).toBeUndefined();
    await document.fonts.load('16px "Kumbh Sans"');
    await document.fonts.load('24px "Material Icons Round"');
    expect(document.fonts.check('16px "Kumbh Sans"')).toBe(true);
    expect(document.fonts.check('24px "Material Icons Round"')).toBe(true);
  });

  it('loads the font files that sit next to it', async () => {
    await document.fonts.load('16px "Kumbh Sans"');
    await document.fonts.load('24px "Material Icons Round"');
    const urls = performance.getEntriesByType('resource').map((entry) => entry.name);
    expect(urls.some((url) => url.endsWith('/fonts/kumbh-sans.woff2'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/fonts/material-icons-round.woff2'))).toBe(true);
  });

  it('styles the .material-icons-round class so icon names render as glyphs', async () => {
    await document.fonts.load('24px "Material Icons Round"');
    expect(iconWidth('material-icons-round', 'delete')).toBeCloseTo(24, 0);
  });

  it('keeps the JavaScript loader from registering the fonts a second time', async () => {
    await import('./load-fonts.js');
    const families = [...document.fonts].map((face) => face.family.replace(/["']/g, ''));
    expect(families.filter((family) => family === 'Kumbh Sans')).toHaveLength(1);
    expect(families.filter((family) => family === 'Material Icons Round')).toHaveLength(1);
  });
});
