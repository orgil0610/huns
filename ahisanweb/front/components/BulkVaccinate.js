'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

const COMMON = ['Боом', 'Бруцеллёз', 'Шүлхий', 'Хонины цэцэг', 'Anthrax', 'Brucellosis', 'Foot-and-mouth', 'Sheep pox'];
const iso = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);

// Sticky bar shown while animals are ticked: one vaccine, one date, applied to every selected animal.
export default function BulkVaccinate({ ids, onDone, onClear }) {
  const [mode, setMode] = useState('given'); // given = already vaccinated, due = schedule for later
  const [vaccine, setVaccine] = useState('');
  const [date, setDate] = useState(iso());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = (m) => { setMode(m); setDate(m === 'given' ? iso() : iso(30)); };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api.bulkVaccinate({ animalIds: ids, vaccine, ...(mode === 'given' ? { administeredOn: date } : { dueOn: date }) });
      onDone(r, mode, vaccine);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <form className="bulkbar" onSubmit={submit} aria-label="Сонгосон малыг вакцинжуулах">
      <div className="bulkcount"><b>{ids.length}</b> сонгосон
        <button type="button" className="linkbtn" onClick={onClear}>Цуцлах</button></div>
      <div className="seg" role="radiogroup" aria-label="Юу хийх">
        <button type="button" role="radio" aria-checked={mode === 'given'} className={mode === 'given' ? 'on' : ''} onClick={() => pick('given')}>Хийсэн</button>
        <button type="button" role="radio" aria-checked={mode === 'due'} className={mode === 'due' ? 'on' : ''} onClick={() => pick('due')}>Товлох</button>
      </div>
      <label>Вакцин
        <input list="vaccine-names" value={vaccine} onChange={(e) => setVaccine(e.target.value)} placeholder="ж: Боом" required maxLength={100} />
        <datalist id="vaccine-names">{COMMON.map((c) => <option key={c} value={c} />)}</datalist></label>
      <label>{mode === 'given' ? 'Хийсэн огноо' : 'Товлосон огноо'}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required max={mode === 'given' ? iso(1) : undefined} /></label>
      <button className="btn gold" disabled={busy || !vaccine.trim()}>{busy ? 'Хадгалж байна…' : mode === 'given' ? `${ids.length} малд хийсэн гэж тэмдэглэх` : `${ids.length} малд товлох`}</button>
      {err && <div className="alert bad" role="alert" style={{ flexBasis: '100%' }}>{err}</div>}
    </form>
  );
}
