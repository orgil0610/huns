'use client';
import { useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { filesToDataUrls } from '@/lib/image';
import { CODES, SPECIES } from '@/lib/species';
import { fmt } from '@/lib/format';
import { CATEGORY_MN } from '@/components/cards';
import ImagePicker from '@/components/ImagePicker';
import { Loading, ErrorBox, Empty, Notice, Photo, Pill } from '@/components/ui';

const MAX = 8;
const BLANK = { name: '', category: 'dairy', speciesCode: '', priceMnt: '', unit: '', quantityAvailable: '', description: '', pickupAvailable: true, deliveryAvailable: false };

// Photos of one listed product: the first is the cover. Add more, move one to the front, or delete one.
function ProductPhotos({ p, act }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const imgs = p.images || [];
  const add = async (files) => {
    const list = [...(files || [])].slice(0, MAX - imgs.length);
    if (!list.length) return;
    setBusy(true);
    await act(async () => api.addProductImages(p.id, await filesToDataUrls(list)), 'Зураг нэмэгдлээ')();
    setBusy(false);
  };
  return (
    <div>
      <div className="gallery">
        {imgs.map((im, i) => (
          <div key={im.id} className={`gitem${i === 0 ? ' latest' : ''}`}>
            <Photo label={`${p.name} ${i + 1}`} ratio="1/1" src={im.url} />
            {i === 0 ? <em>Нүүр</em> : <span><button type="button" className="mini" onClick={act(() => api.setProductCover(p.id, im.id), 'Нүүр зураг солигдлоо')}>Нүүр болгох</button></span>}
            <button type="button" aria-label={`${i + 1}-р зургийг устгах`}
              onClick={(e) => window.confirm('Энэ зургийг устгах уу?') && act(() => api.deleteProductImage(p.id, im.id), 'Зураг устгагдлаа')(e)}>×</button>
          </div>
        ))}
        {imgs.length < MAX && (
          <button type="button" className="gadd" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? '…' : <><span aria-hidden="true">＋</span>Зураг</>}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = e.target.files; add(f); e.target.value = ''; }} />
    </div>
  );
}

function Item({ p, act }) {
  const [q, setQ] = useState(p.quantity_available);
  const del = (e) => {
    if (!window.confirm(`“${p.name}” бүтээгдэхүүнийг бүр мөсөн устгах уу? Зургууд нь хамт устна. Өмнөх захиалгын түүх хадгалагдана.`)) return;
    act(() => api.deleteProduct(p.id), 'Бүтээгдэхүүн устгагдлаа')(e);
  };
  return (
    <div className="card">
      <Photo label={p.name} ratio="16/10" src={p.image_url} code={p.species_code} />
      <div className="row between"><h3>{p.name}</h3><Pill k={p.is_active ? 'ok' : ''}>{p.is_active ? 'Идэвхтэй' : 'Нуусан'}</Pill></div>
      <div className="price">{fmt(p.price_mnt)} <span className="mute small">/ {p.unit}</span></div>
      <div className="mute small">{[p.pickup_available && 'Очиж авах', p.delivery_available && 'Хүргэлт'].filter(Boolean).join(', ')}</div>
      <ProductPhotos p={p} act={act} />
      <label>Үлдэгдэл<input type="number" min="0" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="row tight">
        <button className="btn sm" onClick={act(() => api.updateProduct(p.id, { quantityAvailable: Number(q) }), 'Үлдэгдэл хадгалагдлаа')}>Хадгалах</button>
        <button className="btn ghost sm" onClick={act(() => api.updateProduct(p.id, { isActive: !p.is_active }), p.is_active ? 'Зар нуугдлаа' : 'Зар харагдлаа')}>{p.is_active ? 'Нуух' : 'Харуулах'}</button>
        <button className="btn ghost sm danger" onClick={del}>Устгах</button>
      </div>
    </div>
  );
}

export default function Products() {
  const { data, error, loading, reload } = useApi(() => api.herderProducts(), []);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [images, setImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const act = (fn, ok) => async (e) => { e?.preventDefault?.(); setErr(''); setMsg(''); try { await fn(); setMsg(ok); reload(); } catch (x) { setErr(x.message); } };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.pickupAvailable && !f.deliveryAvailable) { setErr('Очиж авах эсвэл хүргэлтийн аль нэгийг сонгоно уу.'); return; }
    setSaving(true);
    await act(async () => {
      await api.addProduct({ ...f, speciesCode: f.speciesCode || undefined, priceMnt: Number(f.priceMnt), quantityAvailable: Number(f.quantityAvailable), images });
      setF(BLANK); setImages([]); setOpen(false);
    }, 'Бүтээгдэхүүн нэмэгдлээ')();
    setSaving(false);
  };
  return (
    <section>
      <div className="row between"><h1>Миний бүтээгдэхүүн</h1><button className="btn" onClick={() => setOpen(!open)}>{open ? 'Хаах' : '+ Бүтээгдэхүүн нэмэх'}</button></div>
      {open && <form className="card form" style={{ margin: '12px 0' }} onSubmit={submit}>
        <div className="full"><b>Зураг</b><ImagePicker value={images} onChange={setImages} max={MAX} /></div>
        <label>Нэр<input value={f.name} onChange={set('name')} required /></label>
        <label>Ангилал<select value={f.category} onChange={set('category')}>{Object.entries(CATEGORY_MN).map(([c, t]) => <option key={c} value={c}>{t}</option>)}</select></label>
        <label>Ямар малаас<select value={f.speciesCode} onChange={set('speciesCode')}><option value="">Тодорхойгүй</option>{CODES.map((c) => <option key={c} value={c}>{SPECIES[c].mn}</option>)}</select></label>
        <label>Үнэ (₮)<input type="number" min="1" value={f.priceMnt} onChange={set('priceMnt')} required /></label>
        <label>Хэмжээ (ж: 500 г)<input value={f.unit} onChange={set('unit')} required /></label>
        <label>Тоо ширхэг<input type="number" min="0" value={f.quantityAvailable} onChange={set('quantityAvailable')} required /></label>
        <label className="full">Тайлбар<input value={f.description} onChange={set('description')} /></label>
        <label className="check"><input type="checkbox" checked={f.pickupAvailable} onChange={set('pickupAvailable')} />Очиж авах</label>
        <label className="check"><input type="checkbox" checked={f.deliveryAvailable} onChange={set('deliveryAvailable')} />Хүргэлт</label>
        <div className="full"><button className="btn" disabled={saving}>{saving ? 'Хадгалж байна…' : images.length ? `Хадгалах (${images.length} зурагтай)` : 'Хадгалах'}</button></div></form>}
      {err && <div className="alert bad" role="alert">{err}</div>}<Notice>{msg}</Notice>
      {data.products.length === 0 ? <Empty>Бүтээгдэхүүн алга. “Бүтээгдэхүүн нэмэх” дарна уу.</Empty> : <div className="grid" style={{ marginTop: 12 }}>{data.products.map((p) => <Item key={p.id} p={p} act={act} />)}</div>}
    </section>
  );
}
