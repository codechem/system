import { html } from 'lit';
import './cc-table.js';
import '../avatar/cc-avatar.js';
import '../button/cc-button.js';
import type { TableColumn, TableSortDirection } from './cc-table.js';

type Employee = {
  name: string;
  position: string;
  department: string;
  type: string;
  months: number;
};

const employees: Employee[] = [
  { name: 'John Doe', position: 'UX/UI Designer', department: 'Design', type: 'Part-time', months: 2 },
  { name: 'Jane Roe', position: 'Product Manager', department: 'Product', type: 'Contract', months: 3 },
  { name: 'Alex Smith', position: 'Frontend Developer', department: 'Software Engineering', type: 'Full-time', months: 6 },
  { name: 'Sam Taylor', position: 'Backend Developer', department: 'Software Engineering', type: 'Full-time', months: 12 },
  { name: 'Chris Lee', position: 'DevOps Engineer', department: 'Data Engineering', type: 'Full-time', months: 35 },
  { name: 'Pat Morgan', position: 'QA Engineer', department: 'Quality Assurance', type: 'Full-time', months: 0.5 },
];

const tenure = (months: number) => {
  if (months < 1) return `${Math.round(months * 4)} weeks`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const part = (n: number, unit: string) => (n ? `${n} ${unit}${n === 1 ? '' : 's'}` : '');
  return [part(years, 'year'), part(rest, 'month')].filter(Boolean).join(' ');
};

const employeeColumns: TableColumn<Employee>[] = [
  {
    key: 'name',
    label: 'Name',
    sortable: true,
    rowHeader: true,
    width: '200px',
    render: (e) =>
      html`<span aria-hidden="true" style="display: contents"><cc-avatar></cc-avatar></span>${e.name}`,
  },
  { key: 'position', label: 'Job Position' },
  { key: 'department', label: 'Department' },
  { key: 'type', label: 'Employment type' },
  { key: 'months', label: 'Time in company', sortable: true, render: (e) => tenure(e.months) },
  {
    key: 'contact',
    label: 'Contact',
    align: 'center',
    width: '100px',
    render: (e) => html`<cc-button variant="text" color="secondary" size="large" icon-only aria-label=${`Call ${e.name}`}>
        <span class="material-icon" aria-hidden="true">call</span>
      </cc-button>
      <cc-button variant="text" color="secondary" size="large" icon-only aria-label=${`Email ${e.name}`}>
        <span class="material-icon" aria-hidden="true">mail_outline</span>
      </cc-button>`,
  },
];

type Project = { project: string; owner: string; hours: number; due: Date };

const projects: Project[] = [
  { project: 'Website redesign', owner: 'John Doe', hours: 120, due: new Date('2027-02-15') },
  { project: 'Mobile app', owner: 'Jane Roe', hours: 340, due: new Date('2027-05-01') },
  { project: 'Data migration', owner: 'Alex Smith', hours: 48, due: new Date('2027-01-10') },
];

const projectColumns: TableColumn<Project>[] = [
  { key: 'project', label: 'Project', sortable: true, rowHeader: true },
  { key: 'owner', label: 'Owner', sortable: true },
  { key: 'hours', label: 'Hours', sortable: true, align: 'end' },
  {
    key: 'due',
    label: 'Due date',
    sortable: true,
    render: (p) => p.due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  },
];

type Args = {
  sortKey: string;
  sortDirection: TableSortDirection;
  clickableRows: boolean;
  manualSort: boolean;
};

const employeeTable = (a: Args, rows: readonly object[] = employees) =>
  html`<cc-table
    aria-label="Employees"
    sort-key=${a.sortKey}
    sort-direction=${a.sortDirection}
    ?clickable-rows=${a.clickableRows}
    ?manual-sort=${a.manualSort}
    .columns=${employeeColumns}
    .rows=${rows}
  ></cc-table>`;

export default {
  title: 'Components/Table',
  component: 'cc-table',
  tags: ['autodocs'],
  args: {
    sortKey: 'months',
    sortDirection: 'ascending',
    clickableRows: false,
    manualSort: false,
  } satisfies Args,
  argTypes: {
    sortKey: { control: 'select', options: ['', 'name', 'months'] },
    sortDirection: { control: 'inline-radio', options: ['none', 'ascending', 'descending'] },
  },
  render: (a: Args) => employeeTable(a),
};

export const Default = {};

export const ClickableRows = {
  args: { clickableRows: true },
  render: (a: Args) =>
    html`${employeeTable(a)}
      <p id="row-log" style="color: var(--cc-text-medium-emphasis)">Click a row.</p>`,
  play: ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const log = canvasElement.querySelector('#row-log')!;
    canvasElement.querySelector('cc-table')!.addEventListener('row-click', (event) => {
      log.textContent = `Opened ${(event.detail.row as Employee).name}`;
    });
  },
};

export const OtherData = {
  args: { sortKey: 'due', sortDirection: 'ascending' },
  argTypes: { sortKey: { control: 'select', options: ['', 'project', 'owner', 'hours', 'due'] } },
  render: (a: Args) =>
    html`<cc-table
      aria-label="Projects"
      sort-key=${a.sortKey}
      sort-direction=${a.sortDirection}
      ?clickable-rows=${a.clickableRows}
      ?manual-sort=${a.manualSort}
      .columns=${projectColumns}
      .rows=${projects}
    ></cc-table>`,
};

export const Empty = {
  args: { sortKey: '', sortDirection: 'none' },
  render: (a: Args) =>
    html`<cc-table aria-label="Employees" .columns=${employeeColumns} .rows=${[]} ?clickable-rows=${a.clickableRows}>
      <span slot="empty">No employees match these filters.</span>
    </cc-table>`,
};

export const AllVariants = {
  parameters: { controls: { disable: true } },
  render: () =>
    html`<div style="display: grid; gap: 48px">
      ${employeeTable({ sortKey: 'months', sortDirection: 'ascending', clickableRows: true, manualSort: false })}
      ${employeeTable({ sortKey: '', sortDirection: 'none', clickableRows: false, manualSort: false }, [])}
    </div>`,
};
