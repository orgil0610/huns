'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { date, VSTATUS } from '@/lib/format';
import { SPECIES } from '@/lib/species';
import { Loading, ErrorBox, Empty, Notice, Pill } from '@/components/ui';

export default function Health() {
  const { data, error, loading, reload } = useApi(async () => ({ v: (await api.vaccinations()).vaccinations, a: (await api.herderAnimals({})).animals }), []);
  const [f, setF] = useState({ animalId: '', vaccine: '', dueOn: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const act = (fn, ok) => async (e) => { e?.preventDefault(); setErr(''); setMsg(''); try { await fn(); setMsg(ok); reload(); } catch (x) { setErr(x.message); } };
  return (
    <section>
      <h1>Эрүүл мэнд, вакцин</h1>
      <div className="alert ver">“Эмч баталсан” бүртгэлийг малын эмч баталгаажуулсан. Бусад нь таны өөрийн оруулсан бүртгэл бөгөөд худалдан авагчдад тэгж харагдана.</div>
      <form className="card filters" style={{ margin: '16px 0' }} onSubmit={act(() => api.addVaccination(f.animalId || data.a[0].id, { vaccine: f.vaccine, dueOn: f.dueOn }), 'Вакцин нэмэгдлээ')}>
        <label>Мал<select value={f.animalId || data.a[0]?.id || ''} onChange={(e) => setF({ ...f, animalId: e.target.value })}>{data.a.map((x) => <option key={x.id} value={x.id}>{x.tag} · {SPECIES[x.species_code]?.mn}</option>)}</select></label>
        <label>Вакцин<input value={f.vaccine} onChange={(e) => setF({ ...f, vaccine: e.target.value })} required /></label>
        <label>Товлосон огноо<input type="date" value={f.dueOn} onChange={(e) => setF({ ...f, dueOn: e.target.value })} required /></label>
        <button className="btn" disabled={!data.a.length}>Вакцин нэмэх</button>
      </form>
      {err && <div className="alert bad" role="alert">{err}</div>}<Notice>{msg}</Notice>
      {data.v.length === 0 ? <Empty>Вакцины бүртгэл алга.</Empty> : (
        <div className="card scroll"><table className="table"><thead><tr><th>Мал</th><th>Вакцин</th><th>Огноо</th><th>Төлөв</th><th>Эх сурвалж</th><th /></tr></thead><tbody>
          {data.v.map((x) => <tr key={x.id}><td>{x.tag}</td><td>{x.vaccine}</td><td>{date(x.administered_on || x.due_on)}</td><td><Pill k={VSTATUS[x.status][1]}>{VSTATUS[x.status][0]}</Pill></td>
            <td><Pill k={x.verified_by_vet ? 'ver' : ''}>{x.verified_by_vet ? 'Эмч баталсан' : 'Малчин оруулсан'}</Pill></td>
            <td>{x.status !== 'done' && <button className="btn ghost sm" onClick={act(() => api.completeVaccination(x.id, { administeredOn: new Date().toISOString().slice(0, 10) }), 'Хийсэн гэж тэмдэглэлээ')}>Хийсэн</button>}</td></tr>)}
        </tbody></table></div>)}
    </section>
  );
}
