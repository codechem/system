import { LitElement, css, html, nothing } from 'lit';
import { iconStyles } from '../shared/icon-styles.js';
import '../shared/load-tokens.js';

const nextSort = {
  none: 'ascending',
  ascending: 'descending',
  descending: 'none',
} as const;

/**
 * Table header. Mirrors the Figma "Table header" component set: a sortable column header.
 * Place it directly inside a `<th>` (or `role="columnheader"`); it owns that cell's `aria-sort`
 * and keeps it in sync with `sort`, clearing it when the header is removed or moved.
 *
 * @slot - Column name
 * @fires change - When the user changes the sort; read the new value from `sort`
 * @csspart button - The inner native button element (sortable header)
 * @csspart header - The plain label container (non-sortable header, `disabled`)
 */
export class CcTableHeader extends LitElement {
  /** @internal */
  static shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    sort: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    ariaLabel: { attribute: 'aria-label' },
  };

  /** Clicking cycles `none` → `ascending` → `descending` → `none`. */
  declare sort: 'none' | 'ascending' | 'descending';
  /** Non-sortable header: a plain label with no button and no hover, pressed or focus states. An existing `sort` arrow still shows. */
  declare disabled: boolean;
  /** Accessible name for the sort button, when the column name alone is not enough. Not used when `disabled`. */
  declare ariaLabel: string | null;

  /** @internal */
  private cell: Element | null = null;

  constructor() {
    super();
    this.sort = 'none';
    this.disabled = false;
    this.addEventListener('click', this.handleHostClick);
  }

  click() {
    this.shadowRoot?.querySelector('button')?.click();
  }

  /** @internal */
  private handleHostClick = (event: MouseEvent) => {
    if (!this.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  /** @internal */
  private async handleClick() {
    this.sort = nextSort[this.sort] ?? 'none';
    await this.updateComplete;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  connectedCallback() {
    super.connectedCallback();
    this.syncCellSort();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.cell?.removeAttribute('aria-sort');
    this.cell = null;
  }

  updated() {
    this.syncCellSort();
  }

  /** @internal */
  private syncCellSort() {
    const parent = this.parentElement;
    const cell = parent?.matches('th, [role="columnheader"]') ? parent : null;
    if (this.cell && this.cell !== cell) this.cell.removeAttribute('aria-sort');
    this.cell = cell;
    if (!cell) return;
    if (this.sort === 'ascending' || this.sort === 'descending') cell.setAttribute('aria-sort', this.sort);
    else cell.removeAttribute('aria-sort');
  }

  static styles = [
    iconStyles,
    css`
      :host {
        display: block;
      }
      :host([hidden]) {
        display: none;
      }

      .header {
        display: flex;
        align-items: center;
        gap: var(--cc-gap-gap-1);
        box-sizing: border-box;
        width: 100%;
        height: var(--cc-unit-5x);
        padding: 0 var(--cc-padding-padding-1);
        border: none;
        border-radius: var(--cc-unit-1x);
        background: transparent;
        color: var(--cc-text-high-emphasis);
        font-family: var(--cc-typeface-typeface);
        font-weight: var(--cc-font-weight-semi-bold);
        font-size: var(--cc-text-size-label-l);
        line-height: var(--cc-line-height-label-l);
        font-variation-settings: 'YOPQ' 300;
        text-align: start;
      }
      button {
        cursor: pointer;
        transition: var(--cc-motion-fast) var(--cc-motion-ease);
        transition-property: background-color;
      }
      button:hover {
        background: var(--cc-surface-surface-highlight-transparent);
      }
      button:active {
        background: var(--cc-surface-surface-0);
      }
      button:focus-visible {
        outline: 2px solid var(--cc-border-focus);
        outline-offset: 2px;
      }

      .label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .icon {
        font-size: var(--cc-icon-md);
      }
    `,
  ];

  render() {
    const icon =
      this.sort === 'ascending' ? 'arrow_upward' : this.sort === 'descending' ? 'arrow_downward' : undefined;
    const content = html`<span class="label"><slot></slot></span>
      ${icon ? html`<span class="material-icon icon" aria-hidden="true">${icon}</span>` : nothing}`;
    if (this.disabled) return html`<div part="header" class="header">${content}</div>`;
    return html`<button
      part="button"
      class="header"
      type="button"
      aria-label=${this.ariaLabel ?? nothing}
      @click=${this.handleClick}
    >
      ${content}
    </button>`;
  }
}

if (!customElements.get('cc-table-header')) {
  customElements.define('cc-table-header', CcTableHeader);
}

declare global {
  interface HTMLElementTagNameMap {
    'cc-table-header': CcTableHeader;
  }
}
