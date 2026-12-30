import { LitElement, css, html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { iconStyles } from '../shared/icon-styles.js';
import '../shared/load-tokens.js';

/**
 * Checkbox. Mirrors the Figma "Checkbox" component set.
 *
 * @slot - Label text. Without one, set `aria-label`.
 * @fires change - When the user toggles the checkbox, or a form reset changes it
 * @fires input - When the user toggles the checkbox, or a form reset changes it
 */
export class CcCheckbox extends LitElement {
  /** @internal */
  static formAssociated = true;
  /** @internal */
  static shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static properties = {
    checked: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    formDisabled: { state: true },
    size: { type: String, reflect: true },
    name: { type: String, reflect: true },
    value: { type: String },
    ariaLabel: { attribute: 'aria-label' },
  };

  /** @internal */
  private internals = this.attachInternals();

  declare checked: boolean;
  declare disabled: boolean;
  /** @internal */
  declare formDisabled: boolean;
  declare size: 'medium' | 'large';
  declare name: string;
  declare value: string;
  declare ariaLabel: string | null;

  constructor() {
    super();
    this.checked = false;
    this.disabled = false;
    this.formDisabled = false;
    this.size = 'medium';
    this.value = 'on';
  }

  click() {
    this.shadowRoot?.querySelector('input')?.click();
  }

  /** @internal */
  formResetCallback() {
    const checked = this.hasAttribute('checked');
    if (checked === this.checked) return;
    this.checked = checked;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** @internal */
  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    const input = this.shadowRoot?.querySelector('input');
    if (input) input.disabled = disabled;
  }

  updated() {
    this.internals.setFormValue(this.checked ? this.value : null);
  }

  /** @internal */
  private handleInput(event: Event) {
    this.checked = (event.target as HTMLInputElement).checked;
  }

  /** @internal */
  private handleChange() {
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  static styles = [
    iconStyles,
    css`
    :host {
      display: inline-block;
      --_box: var(--cc-unit-4x);
      --_icon: var(--cc-icon-sm);
      --_color: var(--cc-border-medium-contrast);
      --_color-hover: var(--cc-border-low-contrast);
    }
    :host([size='large']) {
      --_box: var(--cc-unit-5x);
      --_icon: var(--cc-icon-md);
    }
    :host([hidden]) {
      display: none;
    }

    label {
      display: inline-flex;
      align-items: center;
      cursor: pointer;
      font-family: var(--cc-typeface-font-family);
      font-weight: var(--cc-font-weight-regular);
      font-size: var(--cc-text-size-label-m);
      line-height: var(--cc-line-height-label-m);
      font-variation-settings: 'YOPQ' 300;
      color: var(--cc-text-high-emphasis);
    }

    .box {
      position: relative;
      display: grid;
      place-items: center;
      flex: none;
      width: var(--_box);
      height: var(--_box);
      transition: opacity var(--cc-motion-fast) var(--cc-motion-ease);
    }

    input {
      position: absolute;
      inset: 0;
      margin: 0;
      opacity: 0;
      cursor: inherit;
    }

    .icons {
      position: relative;
      display: grid;
      font-size: var(--_icon);
      color: var(--_color);
      transition: color var(--cc-motion-fast) var(--cc-motion-ease);
    }
    .material-icon {
      grid-area: 1 / 1;
      transition: var(--cc-motion-base) var(--cc-motion-ease);
      transition-property: opacity, filter;
    }
    input:not(:checked) + .icons .on,
    input:checked + .icons .off {
      opacity: 0;
      filter: blur(var(--cc-motion-blur));
    }
    input:checked + .icons {
      --_color: var(--cc-accent-high-contrast);
      --_color-hover: var(--cc-accent-low-contrast);
    }
    input:focus-visible:not(:checked) + .icons {
      --_color: var(--cc-border-low-contrast);
    }
    label:hover .icons {
      color: var(--_color-hover);
    }
    label:active .box {
      opacity: 0.7;
    }

    input:focus-visible + .icons::after {
      content: '';
      position: absolute;
      inset: calc(1em / 24);
      border-radius: calc(2.44em / 24);
      outline: 2px solid var(--cc-border-focus);
    }

    :host(:disabled) label {
      cursor: not-allowed;
      color: var(--cc-text-disabled);
    }
    :host(:disabled) input + .icons {
      --_color: var(--cc-border-lowest-contrast);
    }
    :host(:disabled) input:checked + .icons {
      --_color: var(--cc-accent-lowest-contrast);
    }
    :host(:disabled) label:hover .icons {
      color: var(--_color);
    }
    :host(:disabled) label:active .box {
      opacity: 1;
    }
  `,
  ];

  render() {
    return html`<label>
      <span class="box">
        <input
          type="checkbox"
          .checked=${live(this.checked)}
          ?disabled=${this.disabled || this.formDisabled}
          aria-label=${this.ariaLabel ?? nothing}
          @input=${this.handleInput}
          @change=${this.handleChange}
        />
        <span class="icons" aria-hidden="true">
          <span class="material-icon off">check_box_outline_blank</span>
          <span class="material-icon on">check_box</span>
        </span>
      </span>
      <slot></slot>
    </label>`;
  }
}

if (!customElements.get('cc-checkbox')) {
  customElements.define('cc-checkbox', CcCheckbox);
}

declare global {
  interface HTMLElementTagNameMap {
    'cc-checkbox': CcCheckbox;
  }
}
