'use client';
import Link from 'next/link';
import { useRouteParam } from '@/lib/useRouteParams';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ageText, date, dueText } from '@/lib/format';
import { saleReadiness } from '@/lib/readiness';
import { Loading, ErrorBox, Photo, Pill, VaxIcon } from '@/components/ui';
import { sexMn, purposeMn } from '@/components/AnimalCard';
import PhotoRecord from '@/components/PhotoRecord';

const STATUS_MN = { healthy: ['Эрүүл', 'ok'], vaccinated: ['Вакцинжсан', 'ok'], for_sale: ['Зарж байна', 'warn'], sold: ['Зарагдсан', ''] };
const VST_MN = { done: ['Хийсэн', 'ok'], upcoming: ['Удахгүй', 'warn'], overdue: ['Хоцорсон', 'bad'] };
const VAX_MN = { up_to_date: 'Вакцин хийгдсэн', upcoming: 'Вакцин удахгүй', overdue: 'Вакцин хоцорсон', no_record: 'Вакцины бүртгэлгүй' };

export default function AnimalDetail() {
  const id = useRouteParam('id');
  const { data, error, loading, reload } = useApi(() => api.herderAnimal(id), [id]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [w, setW] = useState({ recordedOn: new Date().toISOString().slice(0, 10), weightKg: '' });
  const [v, setV] = useState({ vaccine: '', dueOn: '' });
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  const a = data.animal, ready = saleReadiness(a);
  const latest = a.photos[a.photos.length - 1];
  const run = (fn, ok) => async (e) => { e?.preventDefault(); setErr(''); setMsg('');
    try { await fn(); setMsg(ok); reload(); } catch (x) { setErr(x.message); } };
  const max = Math.max(...a.weights.map((x) => Number(x.weight_kg)), 1);
  const events = [
    ...a.weights.map((x) => ({ d: date(x.recorded_on), t: `Жин · ${x.weight_kg} кг` })),
    ...a.photos.map((x) => ({ d: date(x.taken_on), t: `Зураг${x.caption ? ` · ${x.caption}` : ''}` })),
    ...a.vaccinations.map((x) => ({ d: date(x.administered_on || x.due_on), t: `${x.vaccine} · ${VST_MN[x.status][0].toLowerCase()}` })),
  ].sort((p, q) => q.d.localeCompare(p.d));
  const two = { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 16 };
  return (
    <section>
      <Link href={`/herder/livestock/${a.species_code}`} className="small">‹ Жагсаалт руу</Link>
      {err && <div className="alert bad" role="alert" style={{ marginTop: 12 }}>{err}</div>}
      {msg && <div className="alert ok" role="status" style={{ marginTop: 12 }}>{msg}</div>}
      <div className="grid" style={{ ...two, marginTop: 8 }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <Photo label={a.tag} ratio="4/3" src={latest?.url} code={a.species_code} className="flat" />
          <div style={{ padding: 16, display: 'grid', gap: 8 }}>
            <div className="row"><h1 style={{ margin: 0 }}>{a.tag}</h1><VaxIcon a={a} size={26} /><Pill k={STATUS_MN[a.status][1]}>{STATUS_MN[a.status][0]}</Pill></div>
            <div className="mute">{sexMn(a.sex)} · {a.breed} · {ageText(a.age_months)} · {purposeMn(a.purpose)}</div>
            <div className="small">{VAX_MN[a.vaccination_status]}{a.next_due_on && a.vaccination_status !== 'up_to_date' ? ` · дараагийн вакцин ${dueText(a.next_due_on)}` : ''}</div>
            {ready.level === 'ready' && <div className="alert note">Зарахад бэлэн харагдаж байна: вакцинтай, нас, жин хүрсэн.{ready.breeding ? ' Анхаар: үржлийн мал.' : ''}</div>}
            {a.production_note && <div className="small">{a.production_note}</div>}
            <label className="check"><input type="checkbox" checked={a.is_public} onChange={run(() => api.updateAnimal(id, { isPublic: !a.is_public }), 'Харагдах байдал шинэчлэгдлээ')} />Худалдан авагчдад харуулах</label>
            <label>Төлөв<select value={a.status} onChange={(e) => run(() => api.updateAnimal(id, { status: e.target.value }), 'Төлөв шинэчлэгдлээ')()}>
              {Object.entries(STATUS_MN).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label>
          </div>
        </div>
        <PhotoRecord animal={a} onSaved={(t) => { setErr(''); setMsg(t); reload(); }} />
      </div>
      <div className="grid" style={two}>
        <div className="card"><h3>Жингийн бүртгэл</h3>
          <div className="bars">{a.weights.map((x) => <div key={x.id}><b>{x.weight_kg}</b><i style={{ height: `${(x.weight_kg / max) * 130}px` }} /><span className="mute">{date(x.recorded_on).slice(5)}</span></div>)}</div>
          <form className="row" onSubmit={run(() => api.addWeight(id, w), 'Жин хадгалагдлаа')}>
            <input type="date" value={w.recordedOn} onChange={(e) => setW({ ...w, recordedOn: e.target.value })} style={{ width: 160 }} required />
            <input type="number" step="0.1" min="0.1" placeholder="кг" value={w.weightKg} onChange={(e) => setW({ ...w, weightKg: e.target.value })} style={{ width: 100 }} required />
            <button className="btn sm">Жин нэмэх</button></form>
        </div>
        <div className="card"><h3>Вакцин</h3>
          {a.vaccinations.length === 0 && <span className="mute">Вакцин бүртгээгүй.</span>}
          {a.vaccinations.map((x) => (
            <div className="row between" key={x.id}><span>{x.vaccine}<br /><span className="small mute">{date(x.administered_on || x.due_on)}</span></span>
              <span className="row tight"><Pill k={VST_MN[x.status][1]}>{VST_MN[x.status][0]}</Pill>{x.verified_by_vet && <Pill k="ver">Эмч баталсан</Pill>}
                {x.status !== 'done' && <button className="btn ghost sm" onClick={run(() => api.completeVaccination(x.id, { administeredOn: new Date().toISOString().slice(0, 10) }), 'Хийсэн гэж тэмдэглэлээ')}>Хийсэн</button>}</span></div>))}
          <form className="row" onSubmit={run(() => api.addVaccination(id, v), 'Вакцин нэмэгдлээ')}>
            <input placeholder="Вакцины нэр" value={v.vaccine} onChange={(e) => setV({ ...v, vaccine: e.target.value })} style={{ width: 160 }} required />
            <input type="date" value={v.dueOn} onChange={(e) => setV({ ...v, dueOn: e.target.value })} style={{ width: 160 }} required />
            <button className="btn sm">Товлох</button></form>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}><h3>Түүх</h3><ul className="tl">{events.map((e, i) => <li key={i}><b>{e.d}</b> · {e.t}</li>)}</ul></div>
    </section>
  );
}
