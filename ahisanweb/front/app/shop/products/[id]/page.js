'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRouteParam } from '@/lib/useRouteParams';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useCart } from '@/lib/cart';
import { fmt, date } from '@/lib/format';
import { Loading, ErrorBox, Pill } from '@/components/ui';
import { CATEGORY_MN } from '@/components/cards';
import ProductGallery from '@/components/ProductGallery';

export default function ProductPage() {
  const id = useRouteParam('id');
  const router = useRouter();
  const cart = useCart();
  const { data, error, loading, reload } = useApi(() => api.product(id), [id]);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const p = data.product;
  const add = () => {
    const n = Number(qty);
    if (!(n >= 1) || n > p.quantity_available) return setErr(`1-ээс ${p.quantity_available} хооронд сонгоно уу.`);
    cart.add({ id: p.id, name: p.name, price_mnt: p.price_mnt, unit: p.unit, herder_name: p.herder_name, pickup: p.pickup_available, delivery: p.delivery_available }, n);
    router.push('/shop/cart');
  };
  return (
    <section>
      <Link href="/shop/market" className="small">‹ Зах</Link>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 8 }}>
        <ProductGallery images={p.images?.length ? p.images : p.image_url ? [{ id: 'cover', url: p.image_url }] : []} name={p.name} code={p.species_code} />
        <div className="card" style={{ border: 0, background: 'none', padding: 0 }}>
          <div><Pill>{CATEGORY_MN[p.category] || 'Бүтээгдэхүүн'}</Pill></div><h1>{p.name}</h1>
          <div className="stat" style={{ fontSize: '1.6rem' }}>{fmt(p.price_mnt)} <span className="mute small">/ {p.unit}</span></div>
          <p>{p.description}</p>
          <div className="mute small">{p.produced_on && `Үйлдвэрлэсэн ${date(p.produced_on)} · `}{p.quantity_available} үлдсэн · {[p.pickup_available && 'Очиж авах', p.delivery_available && 'Хүргэлт'].filter(Boolean).join(' эсвэл ')}</div>
          <label style={{ maxWidth: 140 }}>Тоо<input type="number" min="1" max={p.quantity_available} value={qty} onChange={(e) => setQty(e.target.value)} /></label>
          {err && <div className="alert bad" role="alert">{err}</div>}
          <div><button className="btn" onClick={add} disabled={p.quantity_available < 1}>{p.quantity_available < 1 ? 'Дууссан' : 'Сагсанд нэмэх'}</button></div>
        </div>
      </div>
      <Link href={`/shop/herders/${p.herder_slug}`} className="card link" style={{ marginTop: 16 }}><h3>Үйлдвэрлэгч: {p.herder_name}</h3><span className="mute small">{p.province}</span></Link>
    </section>
  );
}
