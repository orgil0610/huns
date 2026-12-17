'use client';
import { useState } from 'react';
import Icon from '@/components/Icon';

// Buttons where one is chosen. options: [value, text]
export function Choices({ label, options, value, onChange }) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

export const Select = ({ label, options, value, onChange }) => (
  <label className="field"><span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></label>
);

export const Toggle = ({ children, checked, onChange }) => (
  <label className="toggle"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>
);

// A row on a wide screen; on a phone it opens with a button, so products come first.
export function FilterPanel({ active, onClear, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="filters-box">
      <button type="button" className="btn ghost sm filters-open" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="tune" size={20} />Шүүлтүүр{active > 0 && <b className="badge-count">{active}</b>}</button>
      <div className={`filters-row${open ? ' open' : ''}`}>
        {children}
        {active > 0 && <button type="button" className="text-btn" onClick={onClear}>Цэвэрлэх</button>}
      </div>
    </div>
  );
}
