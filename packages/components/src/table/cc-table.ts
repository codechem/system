import { LitElement, type PropertyValues, type TemplateResult, css, html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { iconStyles } from '../shared/icon-styles.js';
import '../shared/load-tokens.js';
import '../table-header/cc-table-header.js';
import type { CcTableHeader } from '../table-header/cc-table-header.js';

export type TableSortDirection = 'none' | 'ascending' | 'descending';

export type TableCellContent = string | number | Node | TemplateResult | null | undefined;

/** Describes one column. Methods are optional; without them the cell shows `row[key]` as text. */
export type TableColumn<Row extends object = any> = {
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
  /**
   * Value used for sorting and default display. Defaults to `row[key]`. Lists are shown separated by commas and dates
   * as a medium-length date in the browser's language; use `render` for any other format.
   */
  value?(row: Row): unknown;
  /** Cell content: text, a DOM node or a Lit template. Strings are shown as text, never parsed as HTML. */
  render?(row: Row, index: number): TableCellContent;
  /**
   * Custom ascending comparison. Defaults to comparing `value`: numbers, dates, booleans (false first), lists item by
   * item, then text; empty values and empty lists always last. Objects cannot be compared: use `value` or `compare`.
   */
  compare?(a: Row, b: Row): number;
};

export type TableRowClickDetail<Row extends object = any> = { row: Row; index: number };

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const fieldValue = (column: TableColumn, row: object) =>
  column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];

const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime())) ||
  (Array.isArray(value) && value.every(isEmpty));

const isObject = (value: unknown) =>
  typeof value === 'object' && value !== null && !(value instanceof Date) && !Array.isArray(value);

const hasObjects = (value: unknown) => isObject(value) || (Array.isArray(value) && value.some(isObject));

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const displayValue = (value: unknown): unknown => {
  if (value instanceof Date) return isEmpty(value) ? '' : dateFormat.format(value);
  if (Array.isArray(value) && !hasObjects(value)) return value.filter((item) => !isEmpty(item)).map(displayValue).join(', ');
  return value ?? '';
};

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

const interactive = 'a[href], button:not(.row-action), input, select, textarea, label, summary, [tabindex]';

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
export class CcTable<Row extends object = any> extends LitElement {
  static properties = {
    columns: { attribute: false },
    rows: { attribute: false },
    rowKey: { attribute: 'row-key' },
    sortKey: { attribute: 'sort-key', reflect: true },
    sortDirection: { attribute: 'sort-direction', reflect: true },
    manualSort: { attribute: 'manual-sort', type: Boolean, reflect: true },
    clickableRows: { attribute: 'clickable-rows', type: Boolean, reflect: true },
    ariaLabel: { attribute: 'aria-label' },
  };

  /** Column definitions, in display order. */
  declare columns: TableColumn<Row>[];
  /** Data rows: plain objects of any shape. The array is not modified. */
  declare rows: readonly Row[];
  /**
   * Identifies each record: the name of a unique field such as `id`, or a function returning a unique value. Set it when
   * `rows` changes (paging, filtering, refetching) and cells hold state such as inputs or focus, so that state stays
   * with its record. Without it, cells are reused by position.
   */
  declare rowKey: string | ((row: Row) => unknown);
  /** Key of the sorted column, or empty when unsorted. */
  declare sortKey: string;
  /** Sort direction of `sortKey`. Clicking a header cycles `none` → `ascending` → `descending` → `none`. */
  declare sortDirection: TableSortDirection;
  /** Keep `rows` in the given order and only report sort changes, e.g. when the server sorts. */
  declare manualSort: boolean;
  /**
   * Makes rows clickable, with hover and pressed fills, and fires `row-click`. Each row gets a visually hidden button,
   * named after the row header column, for keyboards and assistive tech.
   */
  declare clickableRows: boolean;
  /** Accessible name of the table. */
  declare ariaLabel: string | null;

  constructor() {
    super();
    this.columns = [];
    this.rows = [];
    this.rowKey = '';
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
  get displayRows(): readonly Row[] {
    return this.displayOrder().map((index) => this.rows[index]);
  }

  /** @internal */
  private warnedColumns = new Set<string>();

  /** @internal */
  private warnedKeys = false;

  /** @internal */
  private rowKeys(): unknown[] | null {
    const { rowKey } = this;
    if (!rowKey) return null;
    const keys = this.rows.map((row) =>
      typeof rowKey === 'function' ? rowKey(row) : (row as Record<string, unknown>)[rowKey],
    );
    if (new Set(keys).size === keys.length && !keys.some(isEmpty)) return keys;
    if (!this.warnedKeys) {
      this.warnedKeys = true;
      console.warn('<cc-table>: rowKey must give every row a unique, non-empty value. Cells are reused by position instead.');
    }
    return null;
  }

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
  private handleSort(column: TableColumn<Row>, event: Event) {
    const header = event.target as CcTableHeader;
    this.sortKey = header.sort === 'none' ? '' : column.key;
    this.sortDirection = header.sort;
    this.updateComplete.then(() => this.dispatchEvent(new Event('change', { bubbles: true })));
  }

  /** @internal */
  private activateRow(event: Event, row: Row, index: number) {
    if (!this.clickableRows) return;
    const tr = event.currentTarget as HTMLElement;
    const fromButton = (event.composedPath()[0] as Element).matches('.row-action');
    if (!fromButton && !(document.getSelection()?.isCollapsed ?? true)) return;
    for (const node of event.composedPath()) {
      if (node === tr) break;
      if (node instanceof Element && node.matches(interactive)) return;
    }
    this.dispatchEvent(new CustomEvent<TableRowClickDetail<Row>>('row-click', { bubbles: true, detail: { row, index } }));
  }

  static styles = [
    iconStyles,
    css`
    :host {
      color-scheme: var(--cc-color-scheme);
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
      transition: var(--cc-motion-fast) var(--cc-motion-ease);
      transition-property: background-color;
    }
    tr.clickable:hover {
      background: var(--cc-surface-surface-1-transparent);
    }
    tr.clickable:active {
      background: var(--cc-surface-surface-2-transparent);
    }
    tr.clickable:has(.row-action:focus-visible) {
      outline: 2px solid var(--cc-border-focus);
      outline-offset: -2px;
    }
    tr.clickable > * {
      position: relative;
    }
    .row-action {
      position: absolute;
      inset: 0 auto auto 0;
      width: 1px;
      height: 1px;
      margin: 0;
      padding: 0;
      border: 0;
      overflow: hidden;
      clip-path: inset(50%);
      outline: none;
    }

    .empty > .content {
      justify-content: center;
    }
  `,
  ];

  render() {
    const order = this.displayOrder();
    const keys = this.rowKeys();
    const namedBy = Math.max(0, this.columns.findIndex((column) => column.rowHeader));
    const rowName = (row: Row, position: number) => {
      const text = this.columns[namedBy] && displayValue(fieldValue(this.columns[namedBy], row));
      return text && !isObject(text) ? String(text) : `Row ${position + 1}`;
    };
    const align = (column: TableColumn<Row>) => (column.align && column.align !== 'start' ? column.align : nothing);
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
            ? repeat(order, (index) => (keys ? keys[index] : index), (index, position) => {
                const row = this.rows[index];
                return html`<tr
                  part="row"
                  class=${this.clickableRows ? 'clickable' : nothing}
                  @click=${(event: Event) => this.activateRow(event, row, index)}
                >
                  ${this.columns.map((column, columnIndex) => {
                    const id = this.clickableRows && columnIndex === namedBy ? `row-${index}` : nothing;
                    const action =
                      id === nothing
                        ? nothing
                        : html`<button type="button" class="row-action" aria-label=${rowName(row, position)}></button>`;
                    const content = html`${action}<div class="content" id=${id}>
                        ${column.render ? column.render(row, index) : displayValue(fieldValue(column, row))}
                      </div>`;
                    return column.rowHeader
                      ? html`<th part="cell" scope="row" aria-labelledby=${id} data-align=${align(column)}>${content}</th>`
                      : html`<td part="cell" aria-labelledby=${id} data-align=${align(column)}>${content}</td>`;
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
