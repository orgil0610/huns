'use client';
import Link from 'next/link';
import { useRouteParam } from '@/lib/useRouteParams';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { SPECIES } from '@/lib/species';
import { Badge, Empty, Loading, ErrorBox, Notice, Photo, Pill } from '@/components/ui';
import { ProductCard } from '@/components/cards';
import { ShopAnimalCard } from '@/components/AnimalCard';

export default function HerderProfile() {
  const slug = useRouteParam('slug');
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(async () => {
    const [h, a, p] = await Promise.all([api.herder(slug), api.animals({ herder: slug }), api.products({ herder: slug })]);
    return { h: h.herder, a: a.animals, p: p.products };
  }, [slug]);
  const [msg, setMsg] = useState('');
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { h } = data;
  const fav = async () => { try { await api.addFavorite(h.id); setMsg('Хадгалагдлаа'); } catch (x) { setMsg(user?.role === 'customer' ? x.message : 'Хадгалахын тулд худалдан авагчаар нэвтэрнэ үү.'); } };
  return (
    <section>
      <Link href="/shop" className="small">‹ Нүүр</Link>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 8 }}>
        <Photo label={h.display_name} h={260} src={h.photo_url} />
        <div className="card" style={{ border: 0, background: 'none', padding: 0 }}>
          <h1>{h.display_name}</h1><div className="mute">{[h.province, h.soum && `${h.soum} сум`, h.bag && `${h.bag}-р баг`].filter(Boolean).join(' · ')}</div>
          <div className="row tight">{h.rating && <Pill k="gold">★ {h.rating} ({h.review_count})</Pill>}{h.has_vet_records && <Pill k="ver">Малын эмчийн бүртгэлтэй</Pill>}</div>
          <p>{h.story}</p>
          <div className="row"><button className="btn ghost" onClick={fav}>Хадгалах</button>
            <button className="btn ghost" onClick={() => setMsg('Мессеж илгээх боломж удахгүй нэмэгдэнэ.')}>Малчинд бичих</button></div>
          <Notice>{msg}</Notice></div>
      </div>
      <h2>Сүрэг</h2>
      {/* Only animals this herder keeps (head count above 0). */}
      <div className="row tight">{h.herd.filter((x) => x.head_count > 0).map((x) => <span key={x.species_code} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: '6px 12px' }}><Badge code={x.species_code} size={28} />&nbsp;{SPECIES[x.species_code].mn} {x.head_count}</span>)}</div>
      <h2>Мал</h2>
      {data.a.length ? <div className="grid cards">{data.a.map((a) => <ShopAnimalCard key={a.id} a={a} />)}</div> : <Empty>Нийтэд нээлттэй малын бүртгэл алга.</Empty>}
      <h2>Бүтээгдэхүүн</h2>
      {data.p.length ? <div className="grid">{data.p.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <Empty>Бүтээгдэхүүн алга.</Empty>}
      <h2>Үнэлгээ</h2>
      {h.reviews.length ? h.reviews.map((r, i) => <div className="card" key={i} style={{ marginBottom: 8 }}><b>{r.customer_name} {'★'.repeat(r.rating)}</b>{r.comment}</div>) : <Empty>Үнэлгээ алга. Энэ малчнаас захиалаад анхны үнэлгээг үлдээгээрэй.</Empty>}
    </section>
  );
}
