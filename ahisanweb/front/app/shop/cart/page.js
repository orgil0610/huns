'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { fmt } from '@/lib/format';
import { Photo } from '@/components/ui';
import { Choices } from '@/components/shop/filters';
import Stepper from '@/components/shop/Stepper';
import Icon from '@/components/Icon';

const WAYS = [['pickup', 'Очиж авна'], ['delivery', 'Хүргүүлнэ']];

export default function Cart() {
  const { items, setQuantity, remove, clear, total } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState('pickup');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Same key while the cart is unchanged: pressing "order" again after a lost answer does not buy twice.
  const checkoutKey = useRef(null);
  useEffect(() => { checkoutKey.current = null; }, [items, mode]);
  if (!items.length) return <section className="wrap page"><h1>Сагс</h1><div className="empty"><p>Сагс хоосон байна.</p><Link className="btn" href="/shop/market">Бүтээгдэхүүн үзэх</Link></div></section>;
  const unsupported = items.filter((i) => !i[mode]);
  const sellers = [...new Set(items.map((i) => i.herder_name))];
  async function place() {
    setErr(''); setBusy(true);
    checkoutKey.current ??= crypto.randomUUID?.(); // missing only on plain http addresses
    try { await api.checkout(items.map((i) => ({ productId: i.id, quantity: i.quantity })), mode, checkoutKey.current); clear(); router.push('/shop/orders'); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <section className="wrap page">
      <h1>Сагс</h1>
      <div className="cart">
        <div>{sellers.map((name) => (
          <div className="cart-group" key={name}><h2>{name}</h2>
            <ul>{items.filter((i) => i.herder_name === name).map((i) => (
              <li key={i.id}>
                <Link href={`/shop/products/${i.id}`} tabIndex={-1} aria-hidden="true"><Photo label={i.name} ratio="1/1" src={i.image_url} code={i.species_code} /></Link>
                <div><Link href={`/shop/products/${i.id}`}><b>{i.name}</b></Link><small>{fmt(i.price_mnt)} / {i.unit}</small>
                  <Stepper label={`${i.name}: тоо`} value={i.quantity} max={i.stock} onChange={(n) => setQuantity(i.id, n)} /></div>
                <div><b>{fmt(i.quantity * i.price_mnt)}</b><button type="button" className="icon-btn" aria-label={`${i.name}: сагснаас хасах`} onClick={() => remove(i.id)}><Icon name="delete" size={22} /></button></div>
              </li>))}</ul></div>))}</div>
        <aside className="summary" aria-label="Захиалга">
          <h2>Захиалга</h2>
          <Choices label="Хүлээн авах арга" options={WAYS} value={mode} onChange={setMode} />
          {unsupported.length > 0 && <div className="alert bad">{mode === 'pickup' ? 'Очиж авах' : 'Хүргүүлэх'} боломжгүй: {unsupported.map((i) => i.name).join(', ')}</div>}
          <div className="summary-total"><span>Нийт</span><b>{fmt(total)}</b></div>
          {err && <div className="alert bad" role="alert">{err}</div>}
          {user?.role === 'customer' ? <button type="button" className="btn big block" onClick={place} disabled={busy || unsupported.length > 0}>{busy ? 'Илгээж байна' : 'Захиалах'}</button>
            : <Link className="btn big block" href="/login?role=customer">Нэвтэрч захиалах</Link>}
          <p className="hint">Одоо төлбөр авахгүй. Малчин захиалгыг хүлээж аваад тантай холбогдоно.{sellers.length > 1 && ` ${sellers.length} малчинд тус тусдаа захиалга очно.`}</p>
        </aside>
      </div>
    </section>
  );
}
