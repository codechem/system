import React, { useState } from 'react';
import { motion } from '../tokens';
import { CodeBlock } from './CodeBlock';

const sliders = [
  { name: '--cc-motion-fast', label: 'Fast', max: 1000, step: 10, unit: 'ms' },
  { name: '--cc-motion-base', label: 'Base', max: 1500, step: 10, unit: 'ms' },
  { name: '--cc-motion-slow', label: 'Slow', max: 3000, step: 50, unit: 'ms' },
  { name: '--cc-motion-blur', label: 'Blur', max: 8, step: 0.5, unit: 'px' },
];
const easings = ['ease-out', 'ease-in-out', 'linear', 'cubic-bezier(0.2, 0, 0, 1)', 'cubic-bezier(0.34, 1.56, 0.64, 1)'];

const toCss = (changed: Record<string, string>) => {
  const lines = Object.entries(changed).map(([name, value]) => `    ${name}: ${value};`);
  return `@media (prefers-reduced-motion: no-preference) {\n  :root {\n${lines.join('\n')}\n  }\n}`;
};

/** Live components whose motion tokens can be changed. Only changed values are applied, so reduced motion still works. */
export function MotionPlayground() {
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tab, setTab] = useState(0);

  const set = (name: string, value: string) =>
    setChanged(({ [name]: _, ...rest }) => (value === motion[name] ? rest : { ...rest, [name]: value }));

  return (
    <div className="cc-motion sb-unstyled">
      <div className="cc-motion-controls">
        {sliders.map(({ name, label, max, step, unit }) => {
          const value = changed[name] ?? motion[name];
          return (
            <label key={name}>
              <span>{label}</span>
              <input
                type="range"
                aria-label={label}
                aria-valuetext={value}
                min={0}
                max={max}
                step={step}
                value={parseFloat(value)}
                onChange={(event) => set(name, `${event.target.value}${unit}`)}
              />
              <output>{value}</output>
            </label>
          );
        })}
        <label>
          <span>Easing</span>
          <select value={changed['--cc-motion-ease'] ?? motion['--cc-motion-ease']} onChange={(event) => set('--cc-motion-ease', event.target.value)}>
            {easings.map((easing) => (
              <option key={easing}>{easing}</option>
            ))}
          </select>
        </label>
        <button type="button" disabled={Object.keys(changed).length === 0} onClick={() => setChanged({})}>
          Reset
        </button>
      </div>
      <div className="cc-motion-stage" style={changed}>
        <div className="cc-motion-row">
          <cc-checkbox>Checkbox</cc-checkbox>
          <cc-switch>Switch</cc-switch>
          <cc-button onClick={() => setDialogOpen(true)}>Open dialog</cc-button>
          <cc-chip>Chip</cc-chip>
        </div>
        <cc-radio-group value="monthly" aria-label="Billing">
          <cc-radio value="monthly">Monthly</cc-radio>
          <cc-radio value="yearly">Yearly</cc-radio>
        </cc-radio-group>
        <div role="tablist" aria-label="Example tabs">
          {['Overview', 'Activity'].map((name, index) => (
            <cc-tab key={name} type="line" selected={tab === index} onClick={() => setTab(index)}>
              {name}
            </cc-tab>
          ))}
        </div>
        <cc-accordion heading="Accordion">The content is revealed while the arrow turns.</cc-accordion>
        <cc-dialog heading="Dialog" description="Fades in and out." open={dialogOpen} onclose={() => setDialogOpen(false)}>
          <cc-button slot="actions" onClick={() => setDialogOpen(false)}>
            Close
          </cc-button>
        </cc-dialog>
      </div>
      {Object.keys(changed).length > 0 ? <CodeBlock code={toCss(changed)} language="css" /> : null}
    </div>
  );
}
