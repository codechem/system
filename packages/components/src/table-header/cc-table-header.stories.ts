import { html } from 'lit';
import './cc-table-header.js';
import type { CcTableHeader } from './cc-table-header.js';

const sorts = ['none', 'ascending', 'descending'] as const;

type Args = {
  label: string;
  sort: (typeof sorts)[number];
  disabled: boolean;
};

const header = (a: Args) =>
  html`<cc-table-header sort=${a.sort} ?disabled=${a.disabled}>${a.label}</cc-table-header>`;

const cell = (content: unknown) =>
  html`<table style="border-collapse: collapse">
    <thead>
      <tr><th scope="col" style="width: 180px; padding: 0">${content}</th></tr>
    </thead>
  </table>`;

export default {
  title: 'Components/Table header',
  component: 'cc-table-header',
  tags: ['autodocs'],
  args: {
    label: 'Name',
    sort: 'none',
    disabled: false,
  } satisfies Args,
  argTypes: {
    sort: { control: 'inline-radio', options: sorts },
  },
  render: (a: Args) => cell(header(a)),
};

export const Default = {};
export const Ascending = { args: { sort: 'ascending' } };
export const Descending = { args: { sort: 'descending' } };
export const Disabled = { args: { disabled: true } };

const rows = [
  { name: 'John Doe', role: 'Designer', joined: '2024-03-12' },
  { name: 'Jane Roe', role: 'Engineer', joined: '2023-09-01' },
  { name: 'Alex Smith', role: 'Manager', joined: '2025-01-20' },
];

const columns = ['Name', 'Role', 'Joined'];

const onSort = (event: Event) => {
  const active = event.target as CcTableHeader;
  const table = active.closest('table')!;
  table.querySelectorAll('cc-table-header').forEach((h) => {
    if (h !== active) h.sort = 'none';
  });
  const index = [...table.querySelectorAll('cc-table-header')].indexOf(active);
  const direction = active.sort === 'descending' ? -1 : 1;
  const body = table.tBodies[0];
  const compare = (a: HTMLTableRowElement, b: HTMLTableRowElement) =>
    active.sort === 'none'
      ? Number(a.dataset.order) - Number(b.dataset.order)
      : a.cells[index].textContent!.localeCompare(b.cells[index].textContent!) * direction;
  [...body.rows].sort(compare).forEach((row) => body.append(row));
};

export const SortableTable = {
  parameters: { controls: { disable: true } },
  render: () =>
    html`<table style="border-collapse: collapse; color: var(--cc-text-high-emphasis); font-family: var(--cc-typeface-typeface)" @change=${onSort}>
      <caption style="text-align: start; padding-bottom: 8px">Team members</caption>
      <thead>
        <tr>
          ${columns.map((c) => html`<th scope="col" style="width: 180px; padding: 0">
            <cc-table-header>${c}</cc-table-header>
          </th>`)}
        </tr>
      </thead>
      <tbody>
        ${rows.map((r, i) => html`<tr data-order=${i}>
          <td style="padding: 8px">${r.name}</td>
          <td style="padding: 8px">${r.role}</td>
          <td style="padding: 8px">${r.joined}</td>
        </tr>`)}
      </tbody>
    </table>`,
};

export const AllVariants = {
  parameters: { controls: { disable: true } },
  render: () =>
    html`<table style="border-collapse: separate; border-spacing: 16px 8px">
      <thead>
        ${sorts.map(
          (sort) => html`<tr>
            ${[false, true].map(
              (disabled) => html`<th scope="col" style="width: 180px; padding: 0">${header({ label: 'Name', sort, disabled })}</th>`,
            )}
          </tr>`,
        )}
      </thead>
    </table>`,
};
