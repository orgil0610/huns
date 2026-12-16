'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fmt, ageText } from '@/lib/format';
import { Photo, Pill } from '@/components/ui';
import FavoriteButton from '@/components/FavoriteButton';
import { useCart } from '@/lib/cart';
import { SPECIES } from '@/lib/species';

export const CATEGORY_MN = { dairy: 'Сүүн бүтээгдэхүүн', meat: 'Мах', wool: 'Ноос', cashmere: 'Ноолуур', other: 'Бусад' };

// Photo fills the top of the card edge to edge; the heart and the quick "add to cart" sit outside the link.
export function ProductCard({ p }) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const soldOut = !(p.quantity_available > 0);
  // Same shape the product page stores, so the cart can check pickup / delivery.
  const add = () => {
    cart?.add({ id: p.id, name: p.name, price_mnt: p.price_mnt, unit: p.unit, herder_name: p.herder_name, pickup: p.pickup_available, delivery: p.delivery_available }, 1);
    setAdded(true); setTimeout(() => setAdded(false), 1400);
  };
  return (
    <div className="pcard">
      <FavoriteButton kind="product" id={p.id} name={p.name} />
      <Link className="pmedia" href={`/shop/products/${p.id}`} tabIndex={-1} aria-hidden="true">
        <Photo label={p.name} ratio="4/3" src={p.image_url} code={p.species_code} />
        <span className="chip">{CATEGORY_MN[p.category] || p.category}</span>
        {!soldOut && p.quantity_available <= 5 && <span className="chip hot">Ердөө {p.quantity_available} үлдсэн</span>}
        {p.image_count > 1 && <span className="chip cnt" title={`${p.image_count} зураг`}>📷 {p.image_count}</span>}
      </Link>
      <div className="pbody">
        <Link href={`/shop/products/${p.id}`} className="ptitle"><h3>{p.name}</h3></Link>
        <div className="pmeta">{p.herder_name} · {p.province}</div>
        <div className="pbuy">
          <div className="price">{fmt(p.price_mnt)}<span> / {p.unit}</span></div>
          {cart && (
            <button type="button" className={`addbtn${added ? ' done' : ''}`} onClick={add} disabled={soldOut} aria-label={`${p.name} сагсанд нэмэх`}>
              {soldOut ? 'Дууссан' : added ? '✓ Нэмэгдлээ' : '+ Сагс'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export const HerderCard = ({ h, extra }) => (
  <div className="pcard">
    <FavoriteButton kind="herder" id={h.id} name={h.display_name} />
    <Link className="pmedia" href={`/shop/herders/${h.slug}`} tabIndex={-1} aria-hidden="true">
      <Photo label={h.display_name} ratio="16/10" src={h.photo_url} />
      {h.rating && <span className="chip star">★ {h.rating}</span>}
    </Link>
    <Link className="pbody" href={`/shop/herders/${h.slug}`}>
      <h3>{h.display_name}</h3>
      <div className="pmeta">{h.province}{h.soum ? ` · ${h.soum}` : ''}</div>
      {extra && <div className="pmeta">{extra}</div>}
      {h.has_vet_records && <div><Pill k="ver">Малын эмчийн бүртгэлтэй</Pill></div>}
    </Link>
  </div>
);

export const LiveCard = ({ a }) => (
  <Link className="pcard live" href={`/shop/animals/${a.id}`}>
    <div className="pmedia">
      <Photo label={a.tag} ratio="4/3" src={a.photo_url} code={a.species_code} />
      <span className="chip gold">Амьд мал</span>
    </div>
    <div className="pbody">
      <h3>{a.breed} {SPECIES[a.species_code]?.mn.toLowerCase()} · {a.tag}</h3>
      <div className="pmeta">{ageText(a.age_months)} · {Number(a.latest_weight_kg)} кг · {a.herder_name}</div>
      <span className="go">Бүртгэл үзэх →</span>
    </div>
  </Link>
);
