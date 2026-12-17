'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouteParam } from '@/lib/useRouteParams';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { cartItem, useCart } from '@/lib/cart';
import { fmt, date } from '@/lib/format';
import { Loading, ErrorBox } from '@/components/ui';
import { CATEGORY_MN, ProductCard } from '@/components/cards';
import { Avatar } from '@/components/Avatar';
import FavoriteButton from '@/components/FavoriteButton';
import ProductGallery from '@/components/ProductGallery';
import Stepper from '@/components/shop/Stepper';
import Icon from '@/components/Icon';

function Seller({ slug }) {
  const { data } = useApi(() => api.herder(slug), [slug]);
  const h = data?.herder;
  if (!h) return null;
  return (
    <Link href={`/shop/herders/${h.slug}`} className="seller">
      <Avatar src={h.photo_url} name={h.display_name} size={56} />
      <span><b>{h.display_name}</b><small>{[h.province, h.soum].filter(Boolean).join(', ')}</small></span>
      {h.rating && <span className="seller-rating"><Icon name="star_fill" size={18} className="star" />{h.rating}</span>}
      <Icon name="chevron_right" />
    </Link>
  );
}

function MoreFrom({ slug, name, except }) {
  const { data } = useApi(() => api.products({ herder: slug }), [slug]);
  const others = (data?.products ?? []).filter((p) => p.id !== except).slice(0, 4);
  if (!others.length) return null;
  return <><div className="block-head"><h2>{name}: бусад бүтээгдэхүүн</h2></div><div className="items">{others.map((p) => <ProductCard key={p.id} p={p} />)}</div></>;
}

export default function ProductPage() {
  const id = useRouteParam('id');
  const cart = useCart();
  const { data, error, loading, reload } = useApi(() => api.product(id), [id]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => { setQuantity(1); setAdded(false); }, [id]);
  if (loading && data?.product.id !== id) return <section className="wrap page"><Loading /></section>;
  if (error) return <section className="wrap page"><ErrorBox error={error} onRetry={reload} /></section>;
  const p = data.product, left = p.quantity_available;
  const facts = [
    ['local_shipping', p.pickup_available && p.delivery_available ? 'Очиж авна эсвэл хүргүүлнэ' : p.pickup_available ? 'Очиж авна' : 'Хүргүүлнэ'],
    ['check_circle', left > 0 ? `${left} ширхэг байна` : 'Одоогоор дууссан'],
    p.produced_on && ['eco', `${date(p.produced_on)}-нд бэлтгэсэн`],
  ].filter(Boolean);
  return (
    <section className="wrap page">
      <nav className="crumbs" aria-label="Байршил"><Link href="/shop/market">Бүх бүтээгдэхүүн</Link><Icon name="chevron_right" size={18} /><Link href={`/shop/market?category=${p.category}`}>{CATEGORY_MN[p.category]}</Link></nav>
      <div className="product">
        <ProductGallery key={p.id} images={p.images?.length ? p.images : p.image_url ? [{ id: 'cover', url: p.image_url }] : []} name={p.name} code={p.species_code} />
        <div className="buy">
          <div className="buy-title"><h1>{p.name}</h1><FavoriteButton kind="product" id={p.id} name={p.name} /></div>
          <p className="buy-price">{fmt(p.price_mnt)}<small> / {p.unit}</small></p>
          {p.description && <p>{p.description}</p>}
          <ul className="buy-facts">{facts.map(([icon, text]) => <li key={icon}><Icon name={icon} size={22} />{text}</li>)}</ul>
          {left > 0 && (
            <div className="buy-box">
              <div className="buy-row"><Stepper label="Тоо" value={quantity} max={left} onChange={(n) => { setQuantity(n); setAdded(false); }} /><span>Нийт <b>{fmt(p.price_mnt * quantity)}</b></span></div>
              {added ? <Link className="btn big block" href="/shop/cart"><Icon name="check" />Нэмлээ. Сагс руу очих</Link>
                : <button type="button" className="btn big block" onClick={() => { cart.add(cartItem(p), quantity); setAdded(true); }}><Icon name="shopping_bag" />Сагсанд нэмэх</button>}
            </div>
          )}
          <Seller slug={p.herder_slug} />
        </div>
      </div>
      <MoreFrom slug={p.herder_slug} name={p.herder_name} except={p.id} />
    </section>
  );
}
