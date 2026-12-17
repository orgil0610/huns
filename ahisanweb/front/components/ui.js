'use client';
import { useState } from 'react';
import { SPECIES } from '@/lib/species';
import { assetUrl } from '@/lib/api';

export const Pill = ({ k = '', children }) => <span className={`pill ${k}`}>{children}</span>;

// Photo with a soft placeholder when there is no picture (or it fails to load).
// Give either a fixed height (h) or an aspect ratio (ratio="4/3") so the image fills the card edge to edge.
// ratio="css": the stylesheet decides, so a card can change shape with the width of the page.
export function Photo({ label, h, ratio, src, code, className = '' }) {
  const [broken, setBroken] = useState(false);
  const url = assetUrl(src);
  const style = ratio === 'css' ? {} : ratio ? { aspectRatio: ratio } : { height: h ?? 140 };
  if (url && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`photo ${className}`} src={url} alt={label} style={style} loading="lazy" onError={() => setBroken(true)} />;
  }
  const s = code && SPECIES[code];
  return (
    <div className={`photo ph ${className}`} role="img" aria-label={`${label} (зураггүй)`} style={{ ...style, ...(s ? { '--tint': s.tint } : {}) }}>
      {s && <span className="phmark" aria-hidden="true">{s.l}</span>}
    </div>
  );
}
export function Badge({ code, size = 48 }) {
  const s = SPECIES[code];
  return <span className="badge" aria-hidden="true" style={{ background: s.tint, width: size, height: size, fontSize: size / 2.2 }}>{s.l}</span>;
}
export const Loading = () => <p className="mute" role="status">Ачааллаж байна…</p>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const ErrorBox = ({ error, onRetry }) => (
  <div className="alert bad" role="alert">{error} {onRetry && <button className="btn ghost sm" onClick={onRetry}>Дахин оролдох</button>}</div>
);
export const Notice = ({ children }) => (children ? <div className="alert ok" role="status">{children}</div> : null);

// Round icon that shows vaccination at a glance: check = vaccinated (blue check = vet verified),
// clock = due soon, ! = overdue. Nothing is drawn when there is no record. Always carries a text label.
const SHAPES = {
  ok: <path d="M6 12.5l4 4 8-9" />,
  warn: <path d="M12 7v5l3 2" />,
  bad: <><path d="M12 6.5v7" /><path d="M12 17.5h.01" /></>,
};
export const vaxLabel = (a) => ({
  up_to_date: a.vet_verified ? 'Вакцинжсан · малын эмч баталсан' : 'Вакцинжсан',
  upcoming: 'Вакцин удахгүй хийгдэнэ',
  overdue: 'Вакцин хоцорсон',
  no_record: 'Вакцины бүртгэлгүй',
}[a.vaccination_status]);
export function VaxIcon({ a, size = 20 }) {
  const s = a.vaccination_status;
  if (!s || s === 'no_record') return null;
  const kind = s === 'up_to_date' ? (a.vet_verified ? 'ver' : 'ok') : s === 'overdue' ? 'bad' : 'warn';
  const shape = SHAPES[s === 'up_to_date' ? 'ok' : s === 'overdue' ? 'bad' : 'warn'];
  return (
    <span className={`vi ${kind}`} role="img" aria-label={vaxLabel(a)} title={vaxLabel(a)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shape}</svg>
    </span>
  );
}
// Big tick for checklists: green check when ok, grey dash when not.
export const Tick = ({ ok }) => (
  <span className={`vi ${ok ? 'ok' : 'none'}`} aria-hidden="true" style={{ width: 22, height: 22 }}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{ok ? SHAPES.ok : <path d="M8 12h8" />}</svg>
  </span>
);
