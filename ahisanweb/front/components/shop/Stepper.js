'use client';
import Icon from '@/components/Icon';

// Amount with minus and plus. max is the stock; unknown stock has no upper limit here, the server checks it.
export default function Stepper({ value, onChange, max = Infinity, label }) {
  const set = (n) => onChange(Math.min(max, Math.max(1, Math.round(n) || 1)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Хасах" disabled={value <= 1} onClick={() => set(value - 1)}><Icon name="remove" size={22} /></button>
      <input type="number" inputMode="numeric" min="1" max={Number.isFinite(max) ? max : undefined} aria-label={label} value={value} onChange={(e) => set(Number(e.target.value))} />
      <button type="button" aria-label="Нэмэх" disabled={value >= max} onClick={() => set(value + 1)}><Icon name="add" size={22} /></button>
    </div>
  );
}
