import '@codechem/components';
import { accentTokens, accents, brandTokens, shade } from '../accents';

document.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;

  const copy = target.closest<HTMLElement>('[data-copy]');
  if (copy) {
    const status = document.querySelector('[data-copy-status]')!;
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(copy.dataset.copy!);
      copy.dataset.copied = '';
      setTimeout(() => delete copy.dataset.copied, 1600);
      status.textContent = 'Copied';
    } catch {
      status.textContent = 'Could not copy. Select the text and copy it instead.';
    }
  }

  const tab = target.closest('cc-tab');
  const list = tab?.closest('[role="tablist"]');
  if (tab && list && !tab.hasAttribute('disabled')) {
    list.querySelectorAll('cc-tab').forEach((t) => t.toggleAttribute('selected', t === tab));
    list.dispatchEvent(new CustomEvent('tab-select', { detail: (tab as HTMLElement).dataset.tab ?? tab.textContent!.trim() }));
  }

  const opener = target.closest<HTMLElement>('[data-open]');
  if (opener) document.getElementById(opener.dataset.open!)?.setAttribute('open', '');

  if (target.closest('[data-close]')) target.closest('cc-dialog')?.removeAttribute('open');
});

// Same --sx-* roles as the build-time Shiki theme (src/syntax.ts), for the live theme rule.
// Each line is its own block, and each value is unbreakable, so a long declaration wraps
// after its colon with a hanging indent.
const sx = (role: string, text: string) => `<span style="color: var(--sx-${role})">${text}</span>`;
const line = (html: string) => `<span class="ln">${html}\n</span>`;
const highlightTheme = (vars: string[][]) => {
  const value = (v: string) => {
    const ref = v.match(/^var\((--[\w-]+)\)$/);
    if (ref) return `${sx('fn', 'var')}${sx('punct', '(')}${sx('tag', ref[1])}${sx('punct', ')')}`;
    const unit = v.match(/^(\d+)(\w*)$/);
    return unit ? sx('const', unit[1]) + sx('const', unit[2]) : v;
  };
  const body = vars.length
    ? vars.map(([n, v]) => line(`  ${sx('tag', n)}${sx('punct', ':')} <span class="val">${value(v)}${sx('punct', ';')}</span>`))
    : [line(`  ${sx('comment', '/* No overrides yet */')}`)];
  return [line(`${sx('attr', ':root')} ${sx('punct', '{')}`), ...body, `<span class="ln">${sx('punct', '}')}</span>`].join('');
};

const defaultPalette = 'green';
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

const arrowKeys = (group: HTMLElement, buttons: HTMLButtonElement[], current: () => number, choose: (b: HTMLButtonElement) => void) =>
  group.addEventListener('keydown', (e) => {
    const i = current();
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next: number | undefined;
    if (e.key in step) next = (i + step[e.key] + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    if (next === undefined) return;
    e.preventDefault();
    choose(buttons[next]);
    buttons[next].focus();
  });
const check = (buttons: HTMLButtonElement[], on: (b: HTMLButtonElement) => boolean) =>
  buttons.forEach((b) => {
    b.setAttribute('aria-checked', String(on(b)));
    b.tabIndex = on(b) ? 0 : -1;
  });
const themeTabs = document.querySelector<HTMLElement>('[data-tabs="theme"]');

for (const lab of document.querySelectorAll<HTMLElement>('[data-lab]')) {
  const stage = document.getElementById(lab.dataset.lab!)!;
  const radius = lab.querySelector<HTMLInputElement>('input[type="range"]')!;
  const group = lab.querySelector<HTMLElement>('.swatches')!;
  const swatches = [...group.querySelectorAll<HTMLButtonElement>('button')];
  const output = lab.querySelector<HTMLElement>('[data-css]');
  const copy = lab.querySelector<HTMLButtonElement>('[data-copy-theme]');
  const reset = lab.querySelector<HTMLButtonElement>('[data-reset]');
  const accentName = lab.querySelector('[data-accent-name]');
  const band = lab.closest<HTMLElement>('[data-tint]');
  const themeGroup = lab.querySelector<HTMLElement>('[data-theme-control]');
  const themeButtons = [...(themeGroup?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
  let palette = defaultPalette;
  let theme = document.documentElement.getAttribute('data-cc-theme') ?? 'dark';

  const apply = () => {
    const accent = accents.find((a) => a.palette === palette)!;
    const isDefault = palette === defaultPalette;
    for (const [name, value] of accentTokens(accent, theme)) {
      if (isDefault) stage.style.removeProperty(name);
      else stage.style.setProperty(name, value);
    }
    stage.style.setProperty('--cc-radius', `${radius.value}px`);
    band?.style.setProperty('--tint', shade(accent, 'dark'));
    lab.querySelector('.radius-value')!.textContent = `${radius.value}px`;
    if (accentName) accentName.textContent = title(palette);
    check(swatches, (b) => b.dataset.palette === palette);
    if (themeGroup) {
      if (theme === 'light') stage.setAttribute('data-preview-theme', 'light');
      else stage.removeAttribute('data-preview-theme');
      check(themeButtons, (b) => b.dataset.theme === theme);
    }
    if (output) {
      // Only what differs from the tokens' defaults; an unchanged theme needs no CSS.
      const changed = [
        ...(isDefault ? [] : brandTokens(accent)),
        ...(radius.value === radius.defaultValue ? [] : [['--cc-radius', `${radius.value}px`]]),
      ];
      output.innerHTML = highlightTheme(changed);
      if (copy) {
        copy.dataset.copy = `:root {\n${changed.map(([n, v]) => `  ${n}: ${v};`).join('\n')}\n}`;
        copy.disabled = !changed.length;
      }
      if (reset) reset.disabled = !changed.length;
    }
  };

  const select = (b: HTMLButtonElement) => {
    palette = b.dataset.palette!;
    apply();
  };
  swatches.forEach((b) => b.addEventListener('click', () => select(b)));
  arrowKeys(group, swatches, () => swatches.findIndex((b) => b.dataset.palette === palette), select);

  // The Theme control and the example's tabs show the same theme; either one switches both.
  const syncTabs = () =>
    themeTabs?.querySelector<HTMLElement>(`cc-tab[data-tab="${theme}"]:not([selected])`)?.click();
  const setTheme = (next: string) => {
    if (next === theme || !themeButtons.some((b) => b.dataset.theme === next)) return;
    theme = next;
    apply();
    syncTabs();
  };
  if (themeGroup) {
    const chooseTheme = (b: HTMLButtonElement) => setTheme(b.dataset.theme!);
    themeButtons.forEach((b) => b.addEventListener('click', () => chooseTheme(b)));
    arrowKeys(themeGroup, themeButtons, () => themeButtons.findIndex((b) => b.dataset.theme === theme), chooseTheme);
    themeTabs?.addEventListener('tab-select', (e) => setTheme((e as CustomEvent<string>).detail));
  }
  radius.addEventListener('input', apply);
  reset?.addEventListener('click', () => {
    palette = defaultPalette;
    radius.value = radius.defaultValue;
    apply();
    swatches.find((b) => b.dataset.palette === palette)?.focus();
  });
  apply();
  if (themeGroup) syncTabs();
}

document.querySelectorAll<HTMLElement>('.code-head [role="tablist"]').forEach((tabs) =>
  tabs.addEventListener('tab-select', (e) => {
    const name = (e as CustomEvent<string>).detail;
    const box = tabs.closest('.code')!;
    const panes = [...box.querySelectorAll<HTMLElement>('pre[data-tab]')];
    if (!panes.some((pre) => pre.dataset.tab === name)) return;
    panes.forEach((pre) => {
      pre.hidden = pre.dataset.tab !== name;
      if (!pre.hidden) box.querySelector<HTMLElement>('.code-head [data-copy]')!.dataset.copy = pre.textContent!;
    });
  }),
);

document.querySelectorAll<HTMLElement & { page: number; total: number; pageSize: number }>('cc-pagination[data-total]').forEach((p) =>
  Object.assign(p, { page: 1, total: Number(p.dataset.total), pageSize: 10 }),
);

document.querySelectorAll<HTMLElement & { items: unknown }>('cc-navigation-drawer[data-demo="navigation"]').forEach((d) => {
  // Kept small on purpose: with the group open, the drawer must still fit the demo card without scrolling.
  d.items = [
    { label: 'Projects', icon: 'grid_view', selected: true },
    { label: 'Absence', icon: 'event', children: [{ label: 'Requests', icon: 'inbox' }] },
  ];
});

document.querySelectorAll<HTMLElement & { columns: unknown; rows: unknown }>('cc-table[data-demo="table"]').forEach((t) =>
  Object.assign(t, {
    columns: [
      { key: 'name', label: 'Name', sortable: true, rowHeader: true },
      { key: 'role', label: 'Role', sortable: true },
    ],
    rows: [
      { name: 'John Doe', role: 'Designer' },
      { name: 'Jane Roe', role: 'Developer' },
    ],
  }),
);
