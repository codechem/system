import { LitElement, css, html, nothing } from 'lit';
import '../shared/load-tokens.js';

/**
 * Tab. Mirrors the Figma "Tab" component set. Place it inside an element with `role="tablist"`: the arrow keys, Home
 * and End then move focus to another tab and click it.
 *
 * @slot - Label text
 * @csspart tab - The inner native button element
 */
export class CcTab extends LitElement {
  /** @internal */
  static shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    type: { type: String, reflect: true },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    ariaLabel: { attribute: 'aria-label' },
  };

  declare type: 'enclosed' | 'line';
  declare selected: boolean;
  declare disabled: boolean;
  declare ariaLabel: string | null;

  constructor() {
    super();
    this.type = 'enclosed';
    this.selected = false;
    this.disabled = false;
    this.addEventListener('click', this.handleHostClick);
    this.addEventListener('keydown', this.handleKeydown);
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
  private handleKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tablist = this.closest('[role="tablist"]');
    if (!tablist) return;
    const vertical = tablist.getAttribute('aria-orientation') === 'vertical';
    const rtl = getComputedStyle(tablist).direction === 'rtl';
    const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    if (![next, previous, 'Home', 'End'].includes(event.key)) return;

    // Runs after the app's own listeners, so an app that already handles the key can call preventDefault().
    const move = (bubbled: Event) => {
      if (bubbled !== event || event.defaultPrevented) return;
      const tabs = [...tablist.querySelectorAll('cc-tab')].filter(
        (tab) => tab.closest('[role="tablist"]') === tablist && !tab.disabled && tab.checkVisibility(),
      );
      const step = event.key === next ? 1 : -1;
      const target =
        event.key === 'Home'
          ? tabs[0]
          : event.key === 'End'
            ? tabs.at(-1)
            : tabs[(tabs.indexOf(this) + step + tabs.length) % tabs.length];
      event.preventDefault();
      if (!target || target === this) return;
      target.focus();
      target.click();
    };
    window.addEventListener('keydown', move, { once: true });
  };

  static styles = css`
    :host {
      display: inline-block;
      --_stroke: var(--cc-border-low-contrast);
      --_fg: var(--cc-text-low-emphasis);
      --_edge: inset 0 -2px 0 var(--_stroke);
    }
    :host([selected]) {
      --_fg: var(--cc-accent-high-contrast);
    }
    :host([type='enclosed'][selected]) {
      --_edge:
        inset 2px 0 0 var(--_stroke), inset -2px 0 0 var(--_stroke), inset 0 2px 0 var(--_stroke);
    }
    :host([type='line'][selected]) {
      --_stroke: var(--cc-accent-high-contrast);
      --_edge: inset 0 -3px 0 var(--_stroke);
    }
    :host([disabled]) {
      --_fg: var(--cc-text-disabled);
      --_stroke: var(--cc-border-lowest-contrast);
    }
    :host([disabled][selected]) {
      --_fg: var(--cc-accent-lowest-contrast);
    }
    :host([type='line'][disabled][selected]) {
      --_stroke: var(--cc-accent-lowest-contrast);
    }
    :host([hidden]) {
      display: none;
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      padding: var(--cc-padding-padding-1) var(--cc-padding-padding-3);
      border: none;
      border-radius: var(--cc-radius) var(--cc-radius) 0 0;
      background: transparent;
      color: var(--_fg);
      box-shadow: var(--_edge);
      font-family: var(--cc-typeface-font-family);
      font-weight: var(--cc-font-weight-medium);
      font-size: var(--cc-text-size-body-md);
      line-height: var(--cc-line-height-body-md);
      font-variation-settings: 'YOPQ' 300;
      white-space: nowrap;
      cursor: pointer;
      transition:
        color var(--cc-motion-base) var(--cc-motion-ease),
        box-shadow var(--cc-motion-base) var(--cc-motion-ease),
        background-color var(--cc-motion-fast) var(--cc-motion-ease),
        opacity var(--cc-motion-fast) var(--cc-motion-ease);
    }
    button:hover:not(:disabled) {
      background: var(--cc-surface-surface-2);
    }
    button:active:not(:disabled) {
      opacity: 0.7;
    }
    button:focus-visible {
      outline: 2px solid var(--cc-border-focus);
      outline-offset: var(--cc-unit-0-5x);
    }
    button:disabled {
      cursor: not-allowed;
    }
  `;

  render() {
    return html`<button
      part="tab"
      type="button"
      role="tab"
      aria-selected=${this.selected ? 'true' : 'false'}
      ?disabled=${this.disabled}
      aria-label=${this.ariaLabel ?? nothing}
    >
      <slot></slot>
    </button>`;
  }
}

if (!customElements.get('cc-tab')) {
  customElements.define('cc-tab', CcTab);
}

declare global {
  interface HTMLElementTagNameMap {
    'cc-tab': CcTab;
  }
}
