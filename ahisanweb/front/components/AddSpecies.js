'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { SPECIES, CODES } from '@/lib/species';

// Small row under the herder's cards: add a kind of animal the herder does not keep yet.
export default function AddSpecies({ kept, onAdded }) {
  const missing = CODES.filter((c) => !kept.includes(c));
  const [open, setOpen] = useState(null);
  const [n, setN] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!missing.length) return null;
  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api.setHerdCount(open, Number(n)); setOpen(null); setN(''); onAdded?.(); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="addtype">
      {open ? (
        <form className="row" onSubmit={save}>
          <b>{SPECIES[open].mn}:</b>
          <input type="number" min="1" max="1000000" value={n} onChange={(e) => setN(e.target.value)} placeholder="Хэдэн толгой?" style={{ width: 160 }} required autoFocus />
          <button className="btn sm" disabled={busy}>Нэмэх</button>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(null)}>Болих</button>
          {err && <span className="due bad">{err}</span>}
        </form>
      ) : (
        <>
          <span className="mute small">Өөр мал нэмэх:</span>
          {missing.map((c) => <button key={c} type="button" className="btn ghost sm" onClick={() => setOpen(c)}>+ {SPECIES[c].mn}</button>)}
        </>
      )}
    </div>
  );
}
