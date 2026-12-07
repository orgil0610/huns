'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { CODES, SPECIES } from '@/lib/species';
import { fmt } from '@/lib/format';
import { CATEGORY_MN } from '@/components/cards';
import { Loading, ErrorBox, Empty, Notice, Photo, Pill } from '@/components/ui';

const BLANK = { name: '', category: 'dairy', speciesCode: '', priceMnt: '', unit: '', quantityAvailable: '', description: '', pickupAvailable: true, deliveryAvailable: false };

function Item({ p, act }) {
  const [q, setQ] = useState(p.quantity_available);
  return (
    <div className="card">
      <Photo label={p.name} ratio="16/10" src={p.image_url} code={p.species_code} />
      <div className="row between"><h3>{p.name}</h3><Pill k={p.is_active ? 'ok' : ''}>{p.is_active ? 'Идэвхтэй' : 'Нуусан'}</Pill></div>
      <div className="price">{fmt(p.price_mnt)} <span className="mute small">/ {p.unit}</span></div>
      <div className="mute small">{[p.pickup_available && 'Очиж авах', p.delivery_available && 'Хүргэлт'].filter(Boolean).join(', ')}</div>
      <label>Үлдэгдэл<input type="number" min="0" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="row tight">
        <button className="btn sm" onClick={act(() => api.updateProduct(p.id, { quantityAvailable: Number(q) }), 'Үлдэгдэл хадгалагдлаа')}>Хадгалах</button>
        <button className="btn ghost sm" onClick={act(() => api.updateProduct(p.id, { isActive: !p.is_active }), p.is_active ? 'Зар нуугдлаа' : 'Зар харагдлаа')}>{p.is_active ? 'Нуух' : 'Харуулах'}</button>
      </div>
    </div>
  );
}

export default function Products() {
  const { data, error, loading, reload } = useApi(() => api.herderProducts(), []);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const act = (fn, ok) => async (e) => { e?.preventDefault(); setErr(''); setMsg(''); try { await fn(); setMsg(ok); reload(); } catch (x) { setErr(x.message); } };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <section>
      <div className="row between"><h1>Миний бүтээгдэхүүн</h1><button className="btn" onClick={() => setOpen(!open)}>{open ? 'Хаах' : '+ Бүтээгдэхүүн нэмэх'}</button></div>
      {open && <form className="card form" style={{ margin: '12px 0' }} onSubmit={act(async () => { await api.addProduct({ ...f, speciesCode: f.speciesCode || undefined, priceMnt: Number(f.priceMnt), quantityAvailable: Number(f.quantityAvailable) }); setF(BLANK); setOpen(false); }, 'Бүтээгдэхүүн нэмэгдлээ')}>
        <label>Нэр<input value={f.name} onChange={set('name')} required /></label>
        <label>Ангилал<select value={f.category} onChange={set('category')}>{Object.entries(CATEGORY_MN).map(([c, t]) => <option key={c} value={c}>{t}</option>)}</select></label>
        <label>Ямар малаас<select value={f.speciesCode} onChange={set('speciesCode')}><option value="">Тодорхойгүй</option>{CODES.map((c) => <option key={c} value={c}>{SPECIES[c].mn}</option>)}</select></label>
        <label>Үнэ (₮)<input type="number" min="1" value={f.priceMnt} onChange={set('priceMnt')} required /></label>
        <label>Хэмжээ (ж: 500 г)<input value={f.unit} onChange={set('unit')} required /></label>
        <label>Тоо ширхэг<input type="number" min="0" value={f.quantityAvailable} onChange={set('quantityAvailable')} required /></label>
        <label className="full">Тайлбар<input value={f.description} onChange={set('description')} /></label>
        <label className="check"><input type="checkbox" checked={f.pickupAvailable} onChange={set('pickupAvailable')} />Очиж авах</label>
        <label className="check"><input type="checkbox" checked={f.deliveryAvailable} onChange={set('deliveryAvailable')} />Хүргэлт</label>
        <div className="full"><button className="btn">Хадгалах</button></div></form>}
      {err && <div className="alert bad" role="alert">{err}</div>}<Notice>{msg}</Notice>
      {data.products.length === 0 ? <Empty>Бүтээгдэхүүн алга. “Бүтээгдэхүүн нэмэх” дарна уу.</Empty> : <div className="grid" style={{ marginTop: 12 }}>{data.products.map((p) => <Item key={p.id} p={p} act={act} />)}</div>}
    </section>
  );
}
