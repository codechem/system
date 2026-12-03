import { LitElement, type PropertyValues, type TemplateResult, css, html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { iconStyles } from '../shared/icon-styles.js';
import '../shared/load-tokens.js';
import '../table-header/cc-table-header.js';
import type { CcTableHeader } from '../table-header/cc-table-header.js';

export type TableSortDirection = 'none' | 'ascending' | 'descending';

export type TableCellContent = string | number | Node | TemplateResult | null | undefined;

/** Describes one column. Methods are optional; without them the cell shows `row[key]` as text. */
export type TableColumn<Row extends object = object> = {
  /** Identifies the column and, by default, the row field it shows. */
  key: string;
  /** Column header text. */
  label: string;
  /** Lets people sort by this column. Non-sortable headers are plain labels. */
  sortable?: boolean;
  /** Renders the column as row headers (`<th scope="row">`), e.g. the name column. */
  rowHeader?: boolean;
  /** Horizontal alignment of the header and cells. Defaults to `start`. */
  align?: 'start' | 'center' | 'end';
  /** Width of the column header box, e.g. `200px`. The column is never narrower; the table scrolls instead. */
  width?: string;
  /** Value used for sorting and default display. Defaults to `row[key]`. */
  value?(row: Row): unknown;
  /** Cell content: text, a DOM node or a Lit template. Strings are shown as text, never parsed as HTML. */
  render?(row: Row, index: number): TableCellContent;
  /**
   * Custom ascending comparison. Defaults to comparing `value`: numbers, dates, booleans (false first), lists item by
   * item, then text; empty values and empty lists always last. Objects cannot be compared: use `value` or `compare`.
   */
  compare?(a: Row, b: Row): number;
};

export type TableRowClickDetail = { row: object; index: number };

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const fieldValue = (column: TableColumn, row: object) =>
  column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];

const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (Array.isArray(value) && value.every(isEmpty));

const isObject = (value: unknown) =>
  typeof value === 'object' && value !== null && !(value instanceof Date) && !Array.isArray(value);

const hasObjects = (value: unknown) => isObject(value) || (Array.isArray(value) && value.some(isObject));

const directions: readonly TableSortDirection[] = ['none', 'ascending', 'descending'];

const compareValues = (a: unknown, b: unknown): number => {
  if (Array.isArray(a) || Array.isArray(b)) {
    const x = Array.isArray(a) ? a : [a];
    const y = Array.isArray(b) ? b : [b];
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const order = compareValues(x[i], y[i]);
      if (order) return order;
    }
    return x.length - y.length;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
};

const interactive = 'a[href], button, input, select, textarea, label, summary, [tabindex]';

/**
 * Data table. Mirrors the Figma "Employee table" frame (Absence Platform) as a generic table:
 * pass `columns` and `rows` as properties. Column headers are `<cc-table-header>` elements.
 * Cells render inside the shadow root, so page CSS does not reach them: use `cc-*` components,
 * inline styles, or `<span class="material-icon">` for icons in custom cells.
 *
 * @slot empty - Shown in place of the rows when `rows` is empty. Defaults to "No results".
 * @fires change - When the user changes the sort; read `sortKey` and `sortDirection`
 * @fires row-click - With `clickable-rows`, when a row is activated by click, Enter or Space; `detail` is `{ row, index }`
 * @csspart table - The native table element
 * @csspart header-row - The header row
 * @csspart row - Each body row
 * @csspart cell - Each body cell
 */
export class CcTable extends LitElement {
  static properties = {
    columns: { attribute: false },
    rows: { attribute: false },
    sortKey: { attribute: 'sort-key', reflect: true },
    sortDirection: { attribute: 'sort-direction', reflect: true },
    manualSort: { attribute: 'manual-sort', type: Boolean, reflect: true },
    clickableRows: { attribute: 'clickable-rows', type: Boolean, reflect: true },
    ariaLabel: { attribute: 'aria-label' },
  };

  /** Column definitions, in display order. */
  declare columns: TableColumn[];
  /** Data rows: plain objects of any shape. The array is not modified. */
  declare rows: readonly object[];
  /** Key of the sorted column, or empty when unsorted. */
  declare sortKey: string;
  /** Sort direction of `sortKey`. Clicking a header cycles `none` → `ascending` → `descending` → `none`. */
  declare sortDirection: TableSortDirection;
  /** Keep `rows` in the given order and only report sort changes, e.g. when the server sorts. */
  declare manualSort: boolean;
  /** Makes rows focusable and clickable, with hover and pressed fills, and fires `row-click`. */
  declare clickableRows: boolean;
  /** Accessible name of the table. */
  declare ariaLabel: string | null;

  constructor() {
    super();
    this.columns = [];
    this.rows = [];
    this.sortKey = '';
    this.sortDirection = 'none';
    this.manualSort = false;
    this.clickableRows = false;
  }

  /** @internal */
  private focusBeforeUpdate: HTMLElement | null = null;

  willUpdate(changed: PropertyValues<this>) {
    if (changed.has('sortDirection') && !directions.includes(this.sortDirection)) this.sortDirection = 'none';
    this.focusBeforeUpdate = this.shadowRoot?.activeElement as HTMLElement | null;
  }

  updated() {
    const focused = this.focusBeforeUpdate;
    this.focusBeforeUpdate = null;
    if (focused?.isConnected && !this.shadowRoot!.activeElement) focused.focus({ preventScroll: true });
  }

  /** The rows in display order, after sorting. */
  get displayRows(): readonly object[] {
    return this.displayOrder().map((index) => this.rows[index]);
  }

  /** @internal */
  private warnedColumns = new Set<string>();

  /** @internal */
  private displayOrder(): number[] {
    const order = this.rows.map((_, index) => index);
    const column = this.columns.find((c) => c.key === this.sortKey && c.sortable);
    if (this.manualSort || !column || this.sortDirection === 'none') return order;
    const sign = this.sortDirection === 'descending' ? -1 : 1;
    if (column.compare) return order.sort((a, b) => sign * column.compare!(this.rows[a], this.rows[b]));
    const values = this.rows.map((row) => fieldValue(column, row));
    if (!this.warnedColumns.has(column.key) && values.some(hasObjects)) {
      this.warnedColumns.add(column.key);
      console.warn(
        `<cc-table>: column "${column.key}" is sortable but its values are objects, which cannot be compared. ` +
          'Return a number, string, date or boolean (or a list of them) from value(), or add compare().',
      );
    }
    return order.sort((a, b) => {
      const empty = Number(isEmpty(values[a])) - Number(isEmpty(values[b]));
      return empty || sign * compareValues(values[a], values[b]);
    });
  }

  /** @internal */
  private handleSort(column: TableColumn, event: Event) {
    const header = event.target as CcTableHeader;
    this.sortKey = header.sort === 'none' ? '' : column.key;
    this.sortDirection = header.sort;
    this.updateComplete.then(() => this.dispatchEvent(new Event('change', { bubbles: true })));
  }

  /** @internal */
  private activateRow(event: Event, row: object, index: number) {
    if (!this.clickableRows) return;
    if (event.type === 'click' && !(document.getSelection()?.isCollapsed ?? true)) return;
    const tr = event.currentTarget as HTMLElement;
    for (const node of event.composedPath()) {
      if (node === tr) break;
      if (node instanceof Element && node.matches(interactive)) return;
    }
    this.dispatchEvent(new CustomEvent<TableRowClickDetail>('row-click', { bubbles: true, detail: { row, index } }));
  }

  /** @internal */
  private handleRowKey(event: KeyboardEvent, row: object, index: number) {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    this.activateRow(event, row, index);
  }

  static styles = [
    iconStyles,
    css`
    :host {
      display: block;
      font-family: var(--cc-typeface-typeface);
      font-variation-settings: 'YOPQ' 300;
    }
    :host([hidden]) {
      display: none;
    }

    .scroll {
      overflow-x: auto;
      padding-block: var(--cc-unit-0-5x);
      margin-block: calc(-1 * var(--cc-unit-0-5x));
    }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
    }

    th,
    td {
      padding: 0 var(--cc-gap-gap-2-5);
      text-align: start;
      vertical-align: middle;
    }
    :is(th, td):first-child {
      padding-inline-start: var(--cc-padding-padding-1-5);
    }
    :is(th, td):last-child {
      padding-inline-end: var(--cc-padding-padding-1-5);
    }

    thead th {
      background: var(--cc-surface-surface-1);
      font: inherit;
    }
    thead th:first-child {
      border-start-start-radius: var(--cc-unit-1x);
    }
    thead th:last-child {
      border-start-end-radius: var(--cc-unit-1x);
    }
    [data-align='center'] cc-table-header {
      margin-inline: auto;
    }
    [data-align='end'] cc-table-header {
      margin-inline-start: auto;
    }
    [data-align='center'] cc-table-header::part(button),
    [data-align='center'] cc-table-header::part(header) {
      justify-content: center;
    }
    [data-align='end'] cc-table-header::part(button),
    [data-align='end'] cc-table-header::part(header) {
      justify-content: end;
    }

    tbody :is(th, td) {
      box-sizing: border-box;
      border-top: 1px solid var(--cc-border-lowest-contrast);
      height: var(--cc-unit-10x);
      padding-block: var(--cc-padding-padding-2);
      color: var(--cc-text-medium-emphasis);
      font-weight: var(--cc-font-weight-regular);
      font-size: var(--cc-text-size-body-md);
      line-height: var(--cc-line-height-body-md);
    }
    tbody th {
      color: var(--cc-text-high-emphasis);
      font-weight: var(--cc-font-weight-semi-bold);
      font-size: var(--cc-text-size-label-l);
      line-height: var(--cc-line-height-label-l);
    }
    .content {
      display: flex;
      align-items: center;
      gap: var(--cc-gap-gap-1);
      padding: 0 var(--cc-padding-padding-1);
    }
    [data-align='center'] > .content {
      justify-content: center;
    }
    [data-align='end'] > .content {
      justify-content: end;
    }

    tr.clickable {
      cursor: pointer;
    }
    tr.clickable:hover {
      background: var(--cc-surface-surface-1-transparent);
    }
    tr.clickable:active {
      background: var(--cc-surface-surface-2-transparent);
    }
    tr.clickable:focus-visible {
      outline: 2px solid var(--cc-border-focus);
      outline-offset: -2px;
    }

    .empty > .content {
      justify-content: center;
    }
  `,
  ];

  render() {
    const order = this.displayOrder();
    const align = (column: TableColumn) => (column.align && column.align !== 'start' ? column.align : nothing);
    return html`<div class="scroll">
      <table part="table" aria-label=${this.ariaLabel ?? nothing}>
        <thead>
          <tr part="header-row">
            ${this.columns.map(
              (column) =>
                html`<th scope="col" data-align=${align(column)}>
                  <cc-table-header
                    style=${column.width ? `width: ${column.width}` : nothing}
                    ?disabled=${!column.sortable}
                    .sort=${column.sortable && column.key === this.sortKey ? this.sortDirection : 'none'}
                    @change=${(event: Event) => this.handleSort(column, event)}
                    >${column.label}</cc-table-header
                  >
                </th>`,
            )}
          </tr>
        </thead>
        <tbody>
          ${order.length
            ? repeat(order, (index) => index, (index) => {
                const row = this.rows[index];
                return html`<tr
                  part="row"
                  class=${this.clickableRows ? 'clickable' : nothing}
                  tabindex=${this.clickableRows ? '0' : nothing}
                  @click=${(event: Event) => this.activateRow(event, row, index)}
                  @keydown=${(event: KeyboardEvent) => this.handleRowKey(event, row, index)}
                >
                  ${this.columns.map((column) => {
                    const content = html`<div class="content">
                      ${column.render ? column.render(row, index) : (fieldValue(column, row) ?? '')}
                    </div>`;
                    return column.rowHeader
                      ? html`<th part="cell" scope="row" data-align=${align(column)}>${content}</th>`
                      : html`<td part="cell" data-align=${align(column)}>${content}</td>`;
                  })}
                </tr>`;
              })
            : html`<tr part="row">
                <td part="cell" class="empty" colspan=${this.columns.length || 1}>
                  <div class="content"><slot name="empty">No results</slot></div>
                </td>
              </tr>`}
        </tbody>
      </table>
    </div>`;
  }
}

if (!customElements.get('cc-table')) {
  customElements.define('cc-table', CcTable);
}

declare global {
  interface HTMLElementTagNameMap {
    'cc-table': CcTable;
  }
  interface HTMLElementEventMap {
    'row-click': CustomEvent<TableRowClickDetail>;
  }
}
