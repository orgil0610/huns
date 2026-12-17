'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { date, fmt, STAGES, STAGE_LABEL, FULFIL } from '@/lib/format';
import { Loading, ErrorBox, Notice } from '@/components/ui';
import Icon from '@/components/Icon';

function Review({ o }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5), [comment, setComment] = useState('');
  const [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const send = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.review(o.herder_id, { rating, comment }); setMsg('Үнэлгээ өгсөнд баярлалаа.'); setOpen(false); } catch (x) { setErr(x.message); }
  };
  if (msg) return <Notice>{msg}</Notice>;
  if (!open) return <button type="button" className="btn ghost sm" onClick={() => setOpen(true)}>Малчинд үнэлгээ өгөх</button>;
  return (
    <form className="review-form" onSubmit={send}>
      <div className="rate" role="group" aria-label="Үнэлгээ">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} од`} aria-pressed={rating === n} onClick={() => setRating(n)}><Icon name="star_fill" size={28} className={n <= rating ? 'star' : 'star off'} /></button>)}</div>
      <input aria-label="Сэтгэгдэл" placeholder="Сэтгэгдлээ бичээрэй" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} />
      <button className="btn">Илгээх</button>
      {err && <div className="alert bad" role="alert">{err}</div>}
    </form>
  );
}

function List() {
  const { data, error, loading, reload } = useApi(() => api.myOrders(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.orders.length) return <div className="empty"><p>Захиалга хараахан алга.</p><Link className="btn" href="/shop/market">Бүтээгдэхүүн үзэх</Link></div>;
  return <ul className="orders">{data.orders.map((o) => {
    const step = STAGES.indexOf(o.status);
    return (
      <li key={o.id}>
        <div className="order-head"><div><b>Захиалга {o.order_no}</b><small>{date(o.created_at)} · <Link href={`/shop/herders/${o.herder_slug}`}>{o.herder_name}</Link> · {FULFIL[o.fulfilment]}</small></div><b>{fmt(o.total_mnt)}</b></div>
        <ul className="order-items">{o.items.map((x) => <li key={x.name}><span>{x.name} × {x.quantity}</span><span>{fmt(x.unit_price_mnt * x.quantity)}</span></li>)}</ul>
        <ol className="steps">{STAGES.map((s, k) => <li key={s} className={k <= step ? 'done' : ''} aria-current={k === step ? 'step' : undefined}>{STAGE_LABEL[s]}</li>)}</ol>
        {o.status === 'completed' && <Review o={o} />}
      </li>);
  })}</ul>;
}

export default function Orders() {
  const { user, ready } = useAuth();
  return (
    <section className="wrap page"><h1>Миний захиалга</h1>
      {!ready ? <Loading /> : user?.role === 'customer' ? <List />
        : <div className="empty"><p>Захиалгаа харахын тулд худалдан авагчаар нэвтэрнэ үү.</p><Link className="btn" href="/login?role=customer">Нэвтрэх</Link></div>}
    </section>
  );
}
