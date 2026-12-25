import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { css } from '@codechem/tokens/sheet.js';
import './load-tokens.js';
import { fontModes, googleFontsUrl, loadFontMode } from './load-font-modes.js';

const root = document.documentElement;
const links = () => [...document.head.querySelectorAll<HTMLLinkElement>('link[href^="https://fonts.googleapis.com/"]')];
const setFont = async (mode: string) => {
  root.setAttribute('data-cc-font', mode);
  await new Promise((resolve) => setTimeout(resolve));
};

const isGoogle = (url: string) => url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com');

// Disabled stylesheets are not fetched, so the tests never contact Google.
beforeEach(() => {
  const append = document.head.append.bind(document.head);
  vi.spyOn(document.head, 'append').mockImplementation((...nodes) => {
    nodes.forEach((node) => node instanceof HTMLLinkElement && node.setAttribute('disabled', ''));
    append(...nodes);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  root.removeAttribute('data-cc-font');
  links().forEach((link) => link.remove());
});

afterAll(async () => {
  // A request shows up in resource timing only once it finishes.
  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(performance.getEntriesByType('resource').filter((entry) => isGoogle(entry.name))).toEqual([]);
});

describe('font modes', () => {
  it('make no Google Fonts request for the default Kumbh Sans', async () => {
    expect(links()).toHaveLength(0);
    await setFont('kumbh-sans');
    root.removeAttribute('data-cc-font');
    await new Promise((resolve) => setTimeout(resolve));
    expect(links()).toHaveLength(0);
  });

  it('add the Google Fonts stylesheet for the family data-cc-font picks', async () => {
    await setFont('inter');
    expect(links().map((link) => link.href)).toEqual([
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    ]);
  });

  it('ask only for the weights a family has', async () => {
    await setFont('quicksand');
    expect(links()[0].href).toBe('https://fonts.googleapis.com/css2?family=Quicksand:wght@400;500;600;700&display=swap');
    await setFont('ibm-plex-sans');
    expect(links()[1].href).toBe('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');
  });

  it('add each stylesheet once', async () => {
    await setFont('outfit');
    await setFont('geist');
    await setFont('outfit');
    expect(links().map((link) => link.dataset.ccFont)).toEqual(['outfit', 'geist']);
  });

  it('ignore values that are not a font mode', async () => {
    for (const mode of ['comic-sans', 'constructor', 'toString', 'kumbh-sans', '', null]) {
      expect(() => loadFontMode(mode)).not.toThrow();
      if (mode !== null) await setFont(mode);
    }
    expect(links()).toHaveLength(0);
  });

  it('leave a family the page already has alone', async () => {
    const face = new FontFace('Manrope', 'local("Arial")');
    document.fonts.add(face);
    try {
      await setFont('manrope');
      expect(links()).toHaveLength(0);
    } finally {
      document.fonts.delete(face);
    }
  });

  it('match a family the page already has regardless of case', async () => {
    const face = new FontFace('geist', 'local("Arial")');
    document.fonts.add(face);
    try {
      await setFont('geist');
      expect(links()).toHaveLength(0);
    } finally {
      document.fonts.delete(face);
    }
  });

  it('still load a family whose own face failed', async () => {
    const face = new FontFace('Outfit', 'url("/missing-outfit.woff2")');
    document.fonts.add(face);
    try {
      await face.load().catch(() => undefined);
      expect(face.status).toBe('error');
      await setFont('outfit');
      expect(links().map((link) => link.dataset.ccFont)).toEqual(['outfit']);
    } finally {
      document.fonts.delete(face);
    }
  });

  it('cover every data-cc-font mode in the tokens, with its family', () => {
    const modes = [...css.matchAll(/\[data-cc-font='([\w-]+)'\]\s*\{[^}]*--cc-font-family:\s*'([^']+)'/g)].map((m) => [m[1], m[2]]);
    expect(modes.length).toBeGreaterThan(0);
    expect(Object.fromEntries(modes)).toEqual(Object.fromEntries(Object.entries(fontModes).map(([mode, { family }]) => [mode, family])));
    for (const font of Object.values(fontModes)) expect(googleFontsUrl(font)).toMatch(/^https:\/\/fonts\.googleapis\.com\/css2\?family=[\w+]+:wght@[\d;]+&display=swap$/);
  });
});
