'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { fmt } from '@/lib/format';
import { Empty } from '@/components/ui';

export default function Cart() {
  const { items, remove, clear, total } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState('pickup');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Same key while the cart is unchanged: pressing "order" again after a lost answer does not buy twice.
  const checkoutKey = useRef(null);
  useEffect(() => { checkoutKey.current = null; }, [items, mode]);
  if (!items.length) return <section><h1>Сагс</h1><Empty>Сагс хоосон байна. <Link href="/shop/market">Зах руу орох</Link></Empty></section>;
  const unsupported = items.filter((i) => !(mode === 'pickup' ? i.pickup : i.delivery));
  async function place() {
    setErr(''); setBusy(true);
    checkoutKey.current ??= crypto.randomUUID?.(); // missing only on plain http addresses
    try { await api.checkout(items.map((i) => ({ productId: i.id, quantity: i.quantity })), mode, checkoutKey.current); clear(); router.push('/shop/orders'); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <section>
      <h1>Сагс</h1>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <div className="row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>{items.map((i) => (
          <div className="card" key={i.id}><div className="row between"><div><b>{i.name}</b><br /><span className="small mute">{i.herder_name} · {i.quantity} × {fmt(i.price_mnt)}</span></div>
            <div className="row"><b className="price">{fmt(i.quantity * i.price_mnt)}</b><button className="btn ghost sm" onClick={() => remove(i.id)}>Хасах</button></div></div></div>))}</div>
        <div className="card" style={{ background: 'var(--soft)' }}>
          <h3>Захиалгын дүн</h3><div className="row between"><span>Нийт</span><b className="price">{fmt(total)}</b></div>
          <label>Хүлээн авах<select value={mode} onChange={(e) => setMode(e.target.value)}><option value="pickup">Очиж авах</option><option value="delivery">Хүргэлт</option></select></label>
          {unsupported.length > 0 && <div className="alert bad">{unsupported.map((i) => i.name).join(', ')}: {mode === 'pickup' ? 'очиж авах' : 'хүргэлт'} боломжгүй.</div>}
          <div className="alert note">Төлбөрийн систем удахгүй. Малчин төлбөрөө шууд баталгаажуулна.</div>
          {err && <div className="alert bad" role="alert">{err}</div>}
          {user?.role === 'customer' ? <button className="btn" onClick={place} disabled={busy || unsupported.length > 0}>{busy ? 'Илгээж байна…' : 'Захиалах'}</button>
            : <Link className="btn" href="/login?role=customer">Захиалахын тулд нэвтрэх</Link>}
        </div>
      </div>
    </section>
  );
}
