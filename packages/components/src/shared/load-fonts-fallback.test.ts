import { describe, expect, it } from 'vitest';

(globalThis as unknown as Record<symbol, boolean>)[Symbol.for('@codechem/fonts/loaded')] = true;
const { registerFont } = await import('./load-fonts.js');

const settle = (face: FontFace) => face.loaded.then(
  () => 'loaded',
  () => 'error',
);

describe('font loader when its font files cannot be found (a bundler moved the module)', () => {
  it('removes a face whose file fails to load', async () => {
    const face = registerFont('CC Missing Font', '/missing/cc-missing.woff2', { weight: '400' })!;
    expect([...document.fonts]).toContain(face);
    face.load().catch(() => {});
    expect(await settle(face)).toBe('error');
    expect([...document.fonts]).not.toContain(face);
  });

  it('lets fonts.css take over, so icons still render as glyphs', async () => {
    const broken = registerFont('Material Icons Round', '/missing/material-icons-round.woff2', { weight: '400', display: 'block' })!;
    await import('../fonts/fonts.css');

    const icon = document.createElement('span');
    icon.className = 'material-icons-round';
    icon.textContent = 'delete';
    document.body.append(icon);

    expect(await settle(broken)).toBe('error');
    await document.fonts.load('24px "Material Icons Round"');
    await document.fonts.ready;
    expect(icon.getBoundingClientRect().width).toBeCloseTo(24, 0);
    icon.remove();
  });

  it('does not register a family that is already registered', () => {
    const first = registerFont('CC Duplicate Font', '/missing/cc-duplicate.woff2', { weight: '400' })!;
    expect(registerFont('CC Duplicate Font', '/other.woff2', { weight: '400' })).toBeUndefined();
    expect([...document.fonts].filter((face) => face.family.replace(/["']/g, '') === 'CC Duplicate Font')).toEqual([first]);
    document.fonts.delete(first);
  });
});
