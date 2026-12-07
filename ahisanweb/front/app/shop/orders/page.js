'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { fmt, STAGES, STAGE_LABEL, FULFIL } from '@/lib/format';
import { Empty, Loading, ErrorBox, Notice, Pill } from '@/components/ui';

function Review({ o }) {
  const [open, setOpen] = useState(false); const [r, setR] = useState({ rating: 5, comment: '' }); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const send = async (e) => { e.preventDefault(); setErr(''); try { await api.review(o.herder_id, { rating: Number(r.rating), comment: r.comment }); setMsg('Сэтгэгдэл үлдээсэнд баярлалаа'); setOpen(false); } catch (x) { setErr(x.message); } };
  return <div>{!open && <button className="btn ghost sm" onClick={() => setOpen(true)}>Үнэлгээ өгөх</button>}
    {open && <form className="row" onSubmit={send}><select value={r.rating} onChange={(e) => setR({ ...r, rating: e.target.value })} style={{ width: 90 }}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
      <input placeholder="Сэтгэгдэл" value={r.comment} onChange={(e) => setR({ ...r, comment: e.target.value })} style={{ width: 220 }} /><button className="btn sm">Илгээх</button></form>}
    {err && <div className="alert bad">{err}</div>}<Notice>{msg}</Notice></div>;
}

function List() {
  const { data, error, loading, reload } = useApi(() => api.myOrders(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.orders.length) return <Empty>Захиалга алга. <Link href="/shop/market">Зах руу орох</Link></Empty>;
  return data.orders.map((o) => { const i = STAGES.indexOf(o.status); return (
    <div className="card" key={o.id} style={{ marginBottom: 12 }}>
      <div className="row between"><div><b>#{o.order_no}</b> · {o.items.map((x) => `${x.name} × ${x.quantity}`).join(', ')}<br /><span className="small mute">{o.herder_name} · {FULFIL[o.fulfilment] || o.fulfilment} · {fmt(o.total_mnt)}</span></div>
        {o.status === 'completed' && <Review o={o} />}</div>
      <div className="row tight">{STAGES.map((s, k) => <Pill key={s} k={k <= i ? 'ok' : ''}>{STAGE_LABEL[s]}</Pill>)}</div></div>); });
}
export default function Orders() {
  const { user, ready } = useAuth();
  return (
    <section><h1>Миний захиалга</h1>
      {!ready ? <Loading /> : user?.role === 'customer' ? <List /> : <Empty>Захиалгаа харахын тулд <Link href="/login?role=customer">худалдан авагчаар нэвтэрнэ үү</Link>.</Empty>}
    </section>
  );
}
