'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { fmt } from '@/lib/format';
import { Photo } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import Icon from '@/components/Icon';
import FavoriteButton from '@/components/FavoriteButton';
import { cartItem, useCart } from '@/lib/cart';
import { coverFor } from '@/lib/catalog';
import { SPECIES } from '@/lib/species';

export { CATEGORY_MN } from '@/lib/catalog';

function AddToCart({ p }) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!(p.quantity_available > 0)) return null;
  const add = () => {
    cart.add(cartItem(p), 1);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1400);
  };
  return (
    <button type="button" className={`quick-add${added ? ' done' : ''}`} onClick={add} aria-label={`${p.name}: сагсанд нэмэх`}>
      <Icon name={added ? 'check' : 'add'} size={22} />
      <span className="sr-only" role="status">{added ? 'Сагсанд нэмлээ' : ''}</span>
    </button>
  );
}

// The photo and the name are one link; the heart and the add button sit on top of it.
export function ProductCard({ p }) {
  const left = p.quantity_available;
  return (
    <article className="item">
      <Link href={`/shop/products/${p.id}`} className="item-link">
        <span className="item-photo">
          <Photo label={p.name} ratio="css" src={p.image_url} code={p.species_code} />
          {left < 1 ? <span className="flag muted">Дууссан</span> : left <= 5 && <span className="flag">{left} үлдсэн</span>}
        </span>
        <h3>{p.name}</h3>
        <span className="item-meta">{p.herder_name} · {p.province}</span>
        <span className="item-price">{fmt(p.price_mnt)}<small> / {p.unit}</small></span>
      </Link>
      <div className="item-tools"><FavoriteButton kind="product" id={p.id} name={p.name} /><AddToCart p={p} /></div>
    </article>
  );
}

export function HerderCard({ h }) {
  const place = [h.province, h.soum].filter(Boolean).join(', ');
  return (
    <article className="herder">
      <Link href={`/shop/herders/${h.slug}`} className="herder-link">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="herder-cover" src={coverFor(h.slug)} alt="" loading="lazy" width="1600" height="560" />
        <Avatar src={h.photo_url} name={h.display_name} size={72} />
        <h3>{h.display_name}{h.has_vet_records && <Icon name="verified_fill" size={20} className="vet" />}</h3>
        <span className="item-meta"><Icon name="location_on" size={18} />{place}</span>
        {h.species?.length > 0 && <span className="herder-herd">{h.species.map((c) => SPECIES[c]?.mn).join(', ')}</span>}
        <span className="herder-foot">
          {h.rating ? <span><Icon name="star_fill" size={18} className="star" />{h.rating}<small> · {h.review_count} үнэлгээ</small></span> : <small>Үнэлгээ хараахан алга</small>}
          {h.product_count != null && <small>{h.product_count} бүтээгдэхүүн</small>}
        </span>
      </Link>
      <FavoriteButton kind="herder" id={h.id} name={h.display_name} />
    </article>
  );
}
