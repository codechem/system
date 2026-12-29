import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { html } from 'lit';
import '@codechem/tokens/tokens.css';
import './cc-table.js';
import type { CcTable, TableColumn } from './cc-table.js';
import type { CcTableHeader } from '../table-header/cc-table-header.js';

type Person = { name: string; role: string; hours: number | null };

const people: Person[] = [
  { name: 'John Doe', role: 'Designer', hours: 12 },
  { name: 'jane Roe', role: 'Developer', hours: 2 },
  { name: 'Alex Smith', role: 'Manager', hours: null },
];

const columns: TableColumn<Person>[] = [
  { key: 'name', label: 'Name', sortable: true, rowHeader: true },
  { key: 'role', label: 'Role' },
  { key: 'hours', label: 'Hours', sortable: true, align: 'end' },
];

async function render(
  props: Partial<Pick<CcTable, 'columns' | 'rows'>> = {},
  attributes = '',
  children = '',
) {
  document.body.innerHTML = `<cc-table aria-label="People" ${attributes}>${children}</cc-table>`;
  const el = document.querySelector('cc-table')!;
  el.columns = (props.columns ?? columns) as TableColumn[];
  el.rows = props.rows ?? people;
  await el.updateComplete;
  await Promise.all([...el.shadowRoot!.querySelectorAll('cc-table-header')].map((h) => h.updateComplete));
  await document.fonts.ready;
  return el;
}

const root = (el: CcTable) => el.shadowRoot!;
const rowButton = (tr: HTMLTableRowElement) => tr.querySelector<HTMLButtonElement>('.row-action')!;
const bodyRows = (el: CcTable) => [...root(el).querySelectorAll<HTMLTableRowElement>('tbody tr')];
const column = (el: CcTable, index: number) =>
  bodyRows(el).map((tr) => tr.cells[index].textContent!.trim());
const headers = (el: CcTable) => [...root(el).querySelectorAll<CcTableHeader>('cc-table-header')];
const th = (el: CcTable, index: number) => root(el).querySelectorAll<HTMLTableCellElement>('thead th')[index];

const tokenColor = (token: string) => {
  const probe = document.createElement('div');
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
};

afterEach(async () => {
  await userEvent.unhover(document.body);
  document.body.innerHTML = '';
});

describe('cc-table', () => {
  describe('structure', () => {
    it('renders a native table named by aria-label, with one column header per column', async () => {
      await render();
      await expect.element(page.getByRole('table', { name: 'People', exact: true })).toBeInTheDocument();
      for (const name of ['Name', 'Role', 'Hours'])
        await expect.element(page.getByRole('columnheader', { name, exact: true })).toBeInTheDocument();
    });

    it('uses cc-table-header for every column; only sortable columns are buttons', async () => {
      const el = await render();
      expect(headers(el).map((h) => h.disabled)).toEqual([false, true, false]);
      await expect.element(page.getByRole('button', { name: 'Name', exact: true })).toBeInTheDocument();
      await expect.element(page.getByRole('button', { name: 'Hours', exact: true })).toBeInTheDocument();
      expect(page.getByRole('button', { name: 'Role', exact: true }).elements()).toHaveLength(0);
    });

    it('shows row[key] by default and an empty cell for null', async () => {
      const el = await render();
      expect(column(el, 1)).toEqual(['Designer', 'Developer', 'Manager']);
      expect(column(el, 2)).toEqual(['12', '2', '']);
    });

    it('renders rowHeader columns as row headers', async () => {
      await render();
      await expect.element(page.getByRole('rowheader', { name: 'John Doe', exact: true })).toBeInTheDocument();
      await expect.element(page.getByRole('cell', { name: 'Designer', exact: true })).toBeInTheDocument();
    });

    it('uses value() for display when there is no render()', async () => {
      const el = await render({
        columns: [{ key: 'name', label: 'Name', value: (p: Person) => p.name.toUpperCase() }],
      });
      expect(column(el, 0)).toEqual(['JOHN DOE', 'JANE ROE', 'ALEX SMITH']);
    });

    it('renders strings from render() as text, never as HTML', async () => {
      const el = await render({
        columns: [{ key: 'name', label: 'Name', render: () => '<img src="x" alt="injected">' }],
      });
      expect(root(el).querySelector('tbody img')).toBeNull();
      expect(column(el, 0)[0]).toBe('<img src="x" alt="injected">');
    });

    it('renders DOM nodes and Lit templates from render()', async () => {
      const el = await render({
        columns: [
          {
            key: 'name',
            label: 'Name',
            render: (p: Person) => Object.assign(document.createElement('strong'), { textContent: p.name }),
          },
          { key: 'role', label: 'Role', render: (p: Person) => html`<em>${p.role}</em>` },
        ],
      });
      expect(root(el).querySelector('tbody strong')!.textContent).toBe('John Doe');
      expect(root(el).querySelector('tbody em')!.textContent).toBe('Designer');
    });

    it('passes the original row index to render()', async () => {
      const el = await render(
        { columns: [{ key: 'name', label: 'Name', sortable: true, render: (p: Person, i) => `${i}:${p.name}` }] },
        'sort-key="name" sort-direction="ascending"',
      );
      expect(column(el, 0)).toEqual(['2:Alex Smith', '1:jane Roe', '0:John Doe']);
    });

    it('applies column widths', async () => {
      const el = await render({ columns: [{ key: 'name', label: 'Name', width: '200px' }, { key: 'role', label: 'Role' }] });
      expect(headers(el)[0].getBoundingClientRect().width).toBeCloseTo(200, 0);
    });
  });

  describe('sorting', () => {
    it('cycles none → ascending → descending → none on header clicks and fires change', async () => {
      const el = await render();
      const seen: string[] = [];
      el.addEventListener('change', () => seen.push(`${el.sortKey}:${el.sortDirection}`));
      const name = page.getByRole('button', { name: 'Name', exact: true });

      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['Alex Smith', 'jane Roe', 'John Doe']);
      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['John Doe', 'jane Roe', 'Alex Smith']);
      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['John Doe', 'jane Roe', 'Alex Smith']);
      await expect.poll(() => seen).toEqual(['name:ascending', 'name:descending', ':none']);
      expect(el.getAttribute('sort-key')).toBe('');
    });

    it('keeps the cell aria-sort and the reflected attributes current during change', async () => {
      const el = await render();
      let state = '';
      el.addEventListener('change', () => {
        state = `${el.getAttribute('sort-key')} ${el.getAttribute('sort-direction')} ${th(el, 2).getAttribute('aria-sort')}`;
      });
      await page.getByRole('button', { name: 'Hours', exact: true }).click();
      await expect.poll(() => state).toBe('hours ascending ascending');
    });

    it('resets the previously sorted header when another column is sorted', async () => {
      const el = await render({}, 'sort-key="name" sort-direction="descending"');
      expect(headers(el)[0].sort).toBe('descending');
      await page.getByRole('button', { name: 'Hours', exact: true }).click();
      await expect.poll(() => headers(el).map((h) => h.sort)).toEqual(['none', 'none', 'ascending']);
      expect(th(el, 0).hasAttribute('aria-sort')).toBe(false);
      expect(th(el, 2).getAttribute('aria-sort')).toBe('ascending');
    });

    it('sorts from sort-key and sort-direction without firing change', async () => {
      let changes = 0;
      const count = () => changes++;
      document.addEventListener('change', count);
      const el = await render({}, 'sort-key="hours" sort-direction="descending"');
      expect(column(el, 2)).toEqual(['12', '2', '']);
      el.sortDirection = 'ascending';
      await el.updateComplete;
      expect(column(el, 2)).toEqual(['2', '12', '']);
      document.removeEventListener('change', count);
      expect(changes).toBe(0);
    });

    it('returns to the original order after the third click', async () => {
      const rows = [{ name: 'Mia' }, { name: 'Zoe' }, { name: 'Ava' }];
      const el = await render({ columns: [{ key: 'name', label: 'Name', sortable: true }], rows });
      const name = page.getByRole('button', { name: 'Name', exact: true });
      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['Ava', 'Mia', 'Zoe']);
      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['Zoe', 'Mia', 'Ava']);
      await name.click();
      await expect.poll(() => column(el, 0)).toEqual(['Mia', 'Zoe', 'Ava']);
    });

    it('treats NaN as empty and keeps it last', async () => {
      const rows = [3, NaN, 1, null, 0].map((n) => ({ n }));
      const el = await render({ columns: [{ key: 'n', label: 'N', sortable: true }], rows }, 'sort-key="n" sort-direction="ascending"');
      expect(column(el, 0)).toEqual(['0', '1', '3', 'NaN', '']);
    });

    it('sorts booleans false before true, with null last in both directions', async () => {
      const rows = [true, null, false, true, false].map((active) => ({ active }));
      const el = await render({ columns: [{ key: 'active', label: 'Active', sortable: true }], rows }, 'sort-key="active" sort-direction="ascending"');
      expect(column(el, 0)).toEqual(['false', 'false', 'true', 'true', '']);
      el.sortDirection = 'descending';
      await el.updateComplete;
      expect(column(el, 0)).toEqual(['true', 'true', 'false', 'false', '']);
    });

    describe('lists', () => {
      type Person = { name: string; projects: string[] };
      const people: Person[] = [
        { name: 'A', projects: ['Web', 'Mobile'] },
        { name: 'B', projects: ['Api'] },
        { name: 'C', projects: [] },
        { name: 'D', projects: ['Api', 'Web'] },
        { name: 'E', projects: ['Mobile'] },
      ];
      const projects: TableColumn<Person> = {
        key: 'projects',
        label: 'Projects',
        sortable: true,
        render: (p) => p.projects.join(', '),
      };

      it('compare item by item and put empty lists last in both directions', async () => {
        const el = await render({ columns: [projects] as TableColumn[], rows: people }, 'sort-key="projects" sort-direction="ascending"');
        expect(column(el, 0)).toEqual(['Api', 'Api, Web', 'Mobile', 'Web, Mobile', '']);
        el.sortDirection = 'descending';
        await el.updateComplete;
        expect(column(el, 0)).toEqual(['Web, Mobile', 'Mobile', 'Api, Web', 'Api', '']);
      });

      it('compare numbers in lists as numbers', async () => {
        const rows = [{ v: [2, 10] }, { v: [2, 9] }, { v: [1] }];
        const el = await render(
          { columns: [{ key: 'v', label: 'V', sortable: true, render: (r: { v: number[] }) => r.v.join(' ') }], rows },
          'sort-key="v" sort-direction="ascending"',
        );
        expect(column(el, 0)).toEqual(['1', '2 9', '2 10']);
      });

      it('compare dates in lists by time, not as text', async () => {
        const rows = [{ v: [new Date('2027-01-01')] }, { v: [new Date('2026-12-31')] }];
        const el = await render(
          { columns: [{ key: 'v', label: 'V', sortable: true, render: (r: { v: Date[] }) => r.v[0].toISOString().slice(0, 10) }], rows },
          'sort-key="v" sort-direction="ascending"',
        );
        expect(column(el, 0)).toEqual(['2026-12-31', '2027-01-01']);
      });

      it('treat a list of empty values as empty', async () => {
        const rows = [{ v: [null, ''] }, { v: ['b'] }, { v: ['a'] }];
        const el = await render(
          { columns: [{ key: 'v', label: 'V', sortable: true, render: (r: { v: unknown[] }) => r.v.filter(Boolean).join(' ') }], rows },
          'sort-key="v" sort-direction="descending"',
        );
        expect(column(el, 0)).toEqual(['b', 'a', '']);
      });
    });

    describe('object values', () => {
      type Person = { name: string; projects: { name: string }[] };
      const rows: Person[] = [
        { name: 'A', projects: [{ name: 'Web' }] },
        { name: 'B', projects: [{ name: 'Api' }] },
      ];

      it('warn once per column when sorted without value() or compare(), and keep the order', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const el = await render({
            columns: [{ key: 'projects', label: 'Projects', sortable: true, render: (p: Person) => p.projects[0].name }],
            rows,
          });
          expect(warn).not.toHaveBeenCalled();
          el.sortKey = 'projects';
          el.sortDirection = 'ascending';
          await el.updateComplete;
          el.sortDirection = 'descending';
          await el.updateComplete;
          expect(warn).toHaveBeenCalledTimes(1);
          expect(warn.mock.calls[0][0]).toContain('column "projects"');
          expect(warn.mock.calls[0][0]).toContain('value()');
          expect(column(el, 0)).toEqual(['Web', 'Api']);
        } finally {
          warn.mockRestore();
        }
      });

      it('sort and stay quiet with value()', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const el = await render(
            {
              columns: [
                {
                  key: 'projects',
                  label: 'Projects',
                  sortable: true,
                  value: (p: Person) => p.projects.map((x) => x.name),
                  render: (p: Person) => p.projects[0].name,
                },
              ],
              rows,
            },
            'sort-key="projects" sort-direction="ascending"',
          );
          expect(column(el, 0)).toEqual(['Api', 'Web']);
          expect(warn).not.toHaveBeenCalled();
        } finally {
          warn.mockRestore();
        }
      });
    });

    it('treats an unknown sort-direction as none', async () => {
      const el = await render({}, 'sort-key="name" sort-direction="asc"');
      expect(el.sortDirection).toBe('none');
      expect(column(el, 0)).toEqual(['John Doe', 'jane Roe', 'Alex Smith']);
      expect(headers(el)[0].sort).toBe('none');
    });

    it('keeps cell state and focus with their record when the order changes', async () => {
      const el = await render(
        { columns: [{ key: 'name', label: 'Name', sortable: true, render: (p: Person) => html`<input type="checkbox" aria-label=${`Select ${p.name}`} />` }] },
        'clickable-rows',
      );
      await page.getByRole('checkbox', { name: 'Select John Doe', exact: true }).click();
      rowButton(bodyRows(el)[0]).focus();
      el.sortKey = 'name';
      el.sortDirection = 'ascending';
      await el.updateComplete;
      await expect.element(page.getByRole('checkbox', { name: 'Select John Doe', exact: true })).toBeChecked();
      await expect.element(page.getByRole('checkbox', { name: 'Select Alex Smith', exact: true })).not.toBeChecked();
      expect(el.shadowRoot!.activeElement).toBe(rowButton(bodyRows(el)[2]));
      expect(bodyRows(el)[2].cells[0].querySelector('input')!.getAttribute('aria-label')).toBe('Select John Doe');
    });

    it('compares numbers numerically, text case-insensitively, and puts empty values last', async () => {
      const el = await render({}, 'sort-key="hours" sort-direction="ascending"');
      expect(column(el, 2)).toEqual(['2', '12', '']);
      el.sortKey = 'name';
      await el.updateComplete;
      expect(column(el, 0)).toEqual(['Alex Smith', 'jane Roe', 'John Doe']);
    });

    it('compares dates by time and numeric text naturally', async () => {
      const rows = [
        { label: 'Item 10', due: new Date('2027-03-01') },
        { label: 'Item 9', due: new Date('2026-12-24') },
      ];
      const el = await render(
        {
          columns: [
            { key: 'label', label: 'Label', sortable: true },
            { key: 'due', label: 'Due', sortable: true, render: (r: (typeof rows)[number]) => r.due.toISOString().slice(0, 10) },
          ],
          rows,
        },
        'sort-key="due" sort-direction="ascending"',
      );
      expect(column(el, 1)).toEqual(['2026-12-24', '2027-03-01']);
      el.sortKey = 'label';
      await el.updateComplete;
      expect(column(el, 0)).toEqual(['Item 9', 'Item 10']);
    });

    it('uses a column compare() and value() when given', async () => {
      const el = await render(
        {
          columns: [
            { key: 'role', label: 'Role', sortable: true, compare: (a: Person, b: Person) => b.role.length - a.role.length },
            { key: 'name', label: 'Name', sortable: true, value: (p: Person) => p.name.split(' ')[1] },
          ],
        },
        'sort-key="role" sort-direction="ascending"',
      );
      expect(column(el, 0)).toEqual(['Developer', 'Designer', 'Manager']);
      el.sortKey = 'name';
      await el.updateComplete;
      expect(column(el, 1)).toEqual(['Doe', 'Roe', 'Smith']);
    });

    it('ignores sort-key for non-sortable or unknown columns', async () => {
      const el = await render({}, 'sort-key="role" sort-direction="descending"');
      expect(column(el, 1)).toEqual(['Designer', 'Developer', 'Manager']);
    });

    it('keeps the given order with manual-sort but still reports the sort', async () => {
      const el = await render({}, 'manual-sort');
      let detail = '';
      el.addEventListener('change', () => (detail = `${el.sortKey}:${el.sortDirection}`));
      await page.getByRole('button', { name: 'Name', exact: true }).click();
      await expect.poll(() => detail).toBe('name:ascending');
      expect(column(el, 0)).toEqual(['John Doe', 'jane Roe', 'Alex Smith']);
      expect(headers(el)[0].sort).toBe('ascending');
    });

    it('does not modify the rows array', async () => {
      const rows = [...people];
      const el = await render({ rows }, 'sort-key="name" sort-direction="ascending"');
      expect(el.rows).toBe(rows);
      expect(rows).toEqual(people);
      expect(el.displayRows.map((r) => (r as Person).name)).toEqual(['Alex Smith', 'jane Roe', 'John Doe']);
    });
  });

  describe('clickable rows', () => {
    it('are not focusable or clickable by default', async () => {
      const el = await render();
      let clicks = 0;
      el.addEventListener('row-click', () => clicks++);
      await userEvent.click(bodyRows(el)[0].cells[1]);
      expect(clicks).toBe(0);
      expect(rowButton(bodyRows(el)[0])).toBeNull();
      expect(getComputedStyle(bodyRows(el)[0]).cursor).toBe('auto');
    });

    it('fire row-click with the row and its original index on click, Enter and Space', async () => {
      const el = await render({}, 'clickable-rows sort-key="name" sort-direction="ascending"');
      const seen: string[] = [];
      el.addEventListener('row-click', (event) => seen.push(`${(event.detail.row as Person).name}@${event.detail.index}`));
      await userEvent.click(bodyRows(el)[0].cells[1]);
      rowButton(bodyRows(el)[1]).focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      expect(seen).toEqual(['Alex Smith@2', 'jane Roe@1', 'jane Roe@1']);
    });

    it('are reachable with Tab', async () => {
      const el = await render({ columns: [{ key: 'name', label: 'Name' }] }, 'clickable-rows');
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(rowButton(bodyRows(el)[0]));
    });

    it('offer a button named after the row header, without renaming the row header cell', async () => {
      const el = await render({}, 'clickable-rows');
      const seen: string[] = [];
      el.addEventListener('row-click', (event) => seen.push(event.detail.row.name));
      await expect.element(page.getByRole('rowheader', { name: 'John Doe', exact: true })).toBeInTheDocument();
      const button = page.getByRole('button', { name: 'John Doe', exact: true });
      (button.element() as HTMLButtonElement).click();
      expect(seen).toEqual(['John Doe']);
    });

    it('name the button by row number when the row has no text to use', async () => {
      await render({ columns: [{ key: 'x', label: 'X', render: () => html`<i></i>` }] }, 'clickable-rows');
      await expect.element(page.getByRole('button', { name: 'Row 2', exact: true })).toBeInTheDocument();
    });

    it('do not add scrollable space for the button', async () => {
      const plain = (await render()).getBoundingClientRect().height;
      const el = await render({}, 'clickable-rows');
      const scroll = root(el).querySelector('.scroll')!;
      expect(el.getBoundingClientRect().height).toBe(plain);
      expect(scroll.scrollHeight).toBe(scroll.clientHeight);
    });

    it('ignore clicks on interactive content inside a cell', async () => {
      const el = await render(
        { columns: [{ key: 'name', label: 'Name', render: (p: Person) => html`<button type="button">Email ${p.name}</button>` }] },
        'clickable-rows',
      );
      let clicks = 0;
      el.addEventListener('row-click', () => clicks++);
      await page.getByRole('button', { name: 'Email John Doe', exact: true }).click();
      expect(clicks).toBe(0);
    });

    it('ignore Enter and Space on a cc-button inside a row, which still activates the button', async () => {
      await import('../button/cc-button.js');
      const el = await render(
        { columns: [{ key: 'name', label: 'Name', render: (p: Person) => html`<cc-button aria-label=${`Email ${p.name}`}>Email</cc-button>` }] },
        'clickable-rows',
      );
      let rowClicks = 0;
      let buttonClicks = 0;
      el.addEventListener('row-click', () => rowClicks++);
      root(el).querySelector('cc-button')!.addEventListener('click', () => buttonClicks++);
      await page.getByRole('button', { name: 'Email John Doe', exact: true }).click();
      root(el).querySelector('cc-button')!.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      expect(rowClicks).toBe(0);
      expect(buttonClicks).toBe(3);
    });

    it('do not fire row-click when text was drag-selected', async () => {
      const el = await render({}, 'clickable-rows');
      let clicks = 0;
      el.addEventListener('row-click', () => clicks++);
      const cell = bodyRows(el)[0].cells[1];
      document.getSelection()!.selectAllChildren(cell);
      cell.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
      document.getSelection()!.removeAllRanges();
      expect(clicks).toBe(0);
    });

    it('highlight on hover with surface-1-transparent', async () => {
      const el = await render({}, 'clickable-rows');
      await userEvent.hover(bodyRows(el)[0].cells[1]);
      await expect
        .poll(() => getComputedStyle(bodyRows(el)[0]).backgroundColor)
        .toBe(tokenColor('--cc-surface-surface-1-transparent'));
      expect(getComputedStyle(bodyRows(el)[0]).cursor).toBe('pointer');
    });

    it('do not highlight on hover without clickable-rows', async () => {
      const el = await render();
      await userEvent.hover(bodyRows(el)[0].cells[1]);
      expect(getComputedStyle(bodyRows(el)[0]).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('show the focus ring inside the row', async () => {
      const el = await render({}, 'clickable-rows');
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      const row = bodyRows(el)[0];
      expect(el.shadowRoot!.activeElement).toBe(rowButton(row));
      const style = getComputedStyle(row);
      expect(style.outlineStyle).toBe('solid');
      expect(style.outlineWidth).toBe('2px');
      expect(style.outlineColor).toBe(tokenColor('--cc-border-focus'));
      expect(style.outlineOffset).toBe('-2px');
    });
  });

  describe('empty state', () => {
    it('shows "No results" across all columns', async () => {
      const el = await render({ rows: [] });
      const cell = bodyRows(el)[0].cells[0];
      expect(cell.colSpan).toBe(3);
      expect(cell.textContent!.trim()).toBe('No results');
    });

    it('shows the empty slot when given', async () => {
      await render({ rows: [] }, '', '<span slot="empty">No people match these filters.</span>');
      await expect.element(page.getByText('No people match these filters.')).toBeVisible();
    });
  });

  describe('styles', () => {
    it('matches the Figma header row: 40px, surface-1, 8px top corners, 12px side padding', async () => {
      const el = await render();
      const first = th(el, 0);
      const last = th(el, 2);
      expect(first.getBoundingClientRect().height).toBeCloseTo(40, 0);
      expect(getComputedStyle(first).backgroundColor).toBe(tokenColor('--cc-surface-surface-1'));
      expect(getComputedStyle(first).borderTopLeftRadius).toBe('8px');
      expect(getComputedStyle(last).borderTopRightRadius).toBe('8px');
      expect(getComputedStyle(first).paddingLeft).toBe('12px');
      expect(getComputedStyle(last).paddingRight).toBe('12px');
      expect(getComputedStyle(first).paddingRight).toBe('20px');
    });

    it('matches the Figma rows: 80px, top border, body text in medium emphasis', async () => {
      const el = await render();
      const row = bodyRows(el)[0];
      const cell = row.cells[1];
      expect(cell.getBoundingClientRect().height).toBeCloseTo(80, 0);
      expect(getComputedStyle(cell).borderTopWidth).toBe('1px');
      expect(getComputedStyle(cell).borderTopColor).toBe(tokenColor('--cc-border-lowest-contrast'));
      expect(getComputedStyle(cell).color).toBe(tokenColor('--cc-text-medium-emphasis'));
      expect(getComputedStyle(cell).fontSize).toBe('16px');
      expect(getComputedStyle(cell).lineHeight).toBe('28px');
      expect(getComputedStyle(cell).fontWeight).toBe('400');
      expect(getComputedStyle(cell).fontVariationSettings).toBe('"YOPQ" 300');
    });

    it('styles row headers as semibold label text in high emphasis', async () => {
      const el = await render();
      const cell = bodyRows(el)[0].cells[0];
      expect(getComputedStyle(cell).color).toBe(tokenColor('--cc-text-high-emphasis'));
      expect(getComputedStyle(cell).fontWeight).toBe('600');
      expect(getComputedStyle(cell).lineHeight).toBe('24px');
    });

    it('lines up cell text with the header label (8px inset)', async () => {
      const el = await render();
      const label = headers(el)[1].shadowRoot!.querySelector('.label')!.getBoundingClientRect().left;
      const text = bodyRows(el)[0].cells[1].querySelector('.content')!;
      const range = document.createRange();
      range.selectNodeContents(text);
      expect(range.getBoundingClientRect().left).toBeCloseTo(label, 0);
    });

    it('aligns end and center columns in the header and the cells', async () => {
      const el = await render({
        columns: [
          { key: 'hours', label: 'Hours', sortable: true, align: 'end', width: '200px' },
          { key: 'role', label: 'Role', align: 'center', width: '200px' },
        ],
      });
      const part = (h: CcTableHeader) => h.shadowRoot!.querySelector<HTMLElement>('.header')!;
      expect(getComputedStyle(part(headers(el)[0])).justifyContent).toBe('end');
      expect(getComputedStyle(part(headers(el)[1])).justifyContent).toBe('center');
      const content = (i: number) => bodyRows(el)[0].cells[i].querySelector('.content')!;
      expect(getComputedStyle(content(0)).justifyContent).toBe('end');
      expect(getComputedStyle(content(1)).justifyContent).toBe('center');
    });

    it('lines up centre and end headers with their cells when a width is set', async () => {
      const el = await render({
        columns: [
          { key: 'name', label: 'Name' },
          { key: 'hours', label: 'Hours', sortable: true, align: 'end', width: '100px' },
          { key: 'role', label: 'Role', align: 'center', width: '100px' },
        ],
      });
      el.style.width = '1000px';
      await el.updateComplete;
      const label = (i: number) => headers(el)[i].shadowRoot!.querySelector('.label')!.getBoundingClientRect();
      const text = (i: number) => {
        const range = document.createRange();
        range.selectNodeContents(bodyRows(el)[0].cells[i].querySelector('.content')!);
        return range.getBoundingClientRect();
      };
      expect(label(1).right).toBeCloseTo(text(1).right, 0);
      expect((label(2).left + label(2).right) / 2).toBeCloseTo((text(2).left + text(2).right) / 2, 0);
    });

    it('does not make a full-width page scroll sideways', async () => {
      document.body.style.margin = '0';
      await render();
      expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
      document.body.style.margin = '';
    });

    it('shows header focus rings without clipping', async () => {
      const el = await render();
      const scroll = root(el).querySelector('.scroll')!;
      const ring = 4;
      const button = headers(el)[0].shadowRoot!.querySelector('button')!.getBoundingClientRect();
      const box = scroll.getBoundingClientRect();
      expect(button.top - ring).toBeGreaterThanOrEqual(box.top);
      expect(button.left - ring).toBeGreaterThanOrEqual(box.left);
      expect(box.left).toBeCloseTo(el.getBoundingClientRect().left, 0);
    });

    it('scrolls horizontally instead of overflowing the page', async () => {
      const el = await render({ columns: columns.map((c) => ({ ...c, width: '600px' })) as TableColumn[] });
      el.style.width = '320px';
      await el.updateComplete;
      const scroll = root(el).querySelector('.scroll')!;
      expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
      expect(el.getBoundingClientRect().width).toBeCloseTo(320, 0);
    });

    it('hides with the hidden attribute', async () => {
      const el = await render({}, 'hidden');
      expect(getComputedStyle(el).display).toBe('none');
    });
  });
});

describe('cc-table row-key', () => {
  type Task = { id: number; title: string };
  const taskColumns: TableColumn<Task>[] = [
    { key: 'title', label: 'Title', sortable: true },
    { key: 'note', label: 'Note', render: () => html`<input aria-label="Note" />` },
  ];
  const note = (el: CcTable, row: number) => bodyRows(el)[row].querySelector('input')!;
  const tasks = (...ids: number[]): Task[] => ids.map((id) => ({ id, title: `Task ${id}` }));

  it('does not carry cell state over to another record when the rows change', async () => {
    const el = await render({ columns: taskColumns, rows: tasks(1, 2) }, 'row-key="id"');
    note(el, 0).value = 'typed for task 1';
    el.rows = tasks(3, 4);
    await el.updateComplete;
    expect(note(el, 0).value).toBe('');
  });

  it('keeps cell state with its record when rows are replaced by copies and move', async () => {
    const el = await render({ columns: taskColumns, rows: tasks(1, 2) }, 'row-key="id"');
    note(el, 0).value = 'typed for task 1';
    el.rows = tasks(2, 3, 1);
    await el.updateComplete;
    expect([0, 1, 2].map((row) => note(el, row).value)).toEqual(['', '', 'typed for task 1']);
  });

  it('accepts a function', async () => {
    const el = await render({ columns: taskColumns, rows: tasks(1) });
    el.rowKey = (task: Task) => `task-${task.id}`;
    await el.updateComplete;
    note(el, 0).value = 'typed for task 1';
    el.rows = tasks(2, 1);
    await el.updateComplete;
    expect(note(el, 1).value).toBe('typed for task 1');
  });

  it.each([
    ['duplicate', tasks(1, 1)],
    ['missing', [{ title: 'A' }, { title: 'B' }]],
  ])('warns once about %s keys and still shows every row', async (_, rows) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await render({ columns: taskColumns, rows }, 'row-key="id"');
    el.requestUpdate();
    await el.updateComplete;
    expect(bodyRows(el)).toHaveLength(2);
    expect(warn.mock.calls.filter(([text]) => String(text).includes('rowKey'))).toHaveLength(1);
    warn.mockRestore();
  });
});

describe('cc-table default cell text', () => {
  const text = async (value: unknown) =>
    column(await render({ columns: [{ key: 'v', label: 'Value' }], rows: [{ v: value }] }), 0)[0];

  it('separates list items and skips empty ones', async () => {
    expect(await text(['red', null, 'blue', 3])).toBe('red, blue, 3');
  });

  it('shows dates as a short local date, also in lists', async () => {
    const date = new Date(2027, 1, 15, 13, 30);
    const short = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
    expect(await text(date)).toBe(short);
    expect(await text([date])).toBe(short);
  });

  it('shows an invalid date as an empty cell', async () => {
    expect(await text(new Date('nope'))).toBe('');
  });

  it('still renders templates returned by value()', async () => {
    const el = await render({ columns: [{ key: 'v', label: 'Value', value: () => html`<b>Bold</b>` }], rows: [{}] });
    expect(root(el).querySelector('tbody b')!.textContent).toBe('Bold');
  });
});

describe('cc-table types', () => {
  it('lets inline columns and row-click listeners read row fields without a cast', async () => {
    const el = await render();
    el.columns = [{ key: 'name', label: 'Name', value: (row) => row.name.toUpperCase() }];
    const typed: CcTable<Person> = el;
    typed.columns = columns;
    // @ts-expect-error Person has no field "nope"
    typed.columns = [{ key: 'name', label: 'Name', value: (row) => row.nope }];
    typed.columns = [{ key: 'name', label: 'Name', value: (row) => row.name.toUpperCase() }];
    el.addEventListener('row-click', (event) => event.detail.row.name);
    await el.updateComplete;
    expect(column(el, 0)[0]).toBe('JOHN DOE');
  });
});
