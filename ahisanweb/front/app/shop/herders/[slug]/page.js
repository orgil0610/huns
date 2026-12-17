'use client';
import Link from 'next/link';
import { useRouteParam } from '@/lib/useRouteParams';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { coverFor } from '@/lib/catalog';
import { date } from '@/lib/format';
import { SPECIES } from '@/lib/species';
import { Empty, Loading, ErrorBox } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { ProductCard } from '@/components/cards';
import { ShopAnimalCard } from '@/components/AnimalCard';
import FavoriteButton from '@/components/FavoriteButton';
import Icon from '@/components/Icon';

const Stars = ({ n }) => <span className="stars" role="img" aria-label={`5-аас ${n}`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star_fill" size={18} className={i <= n ? 'star' : 'star off'} />)}</span>;

export default function HerderProfile() {
  const slug = useRouteParam('slug');
  const { data, error, loading, reload } = useApi(async () => {
    const [h, a, p] = await Promise.all([api.herder(slug), api.animals({ herder: slug }), api.products({ herder: slug })]);
    return { h: h.herder, animals: a.animals, products: p.products };
  }, [slug]);
  if (loading && !data) return <section className="wrap page"><Loading /></section>;
  if (error) return <section className="wrap page"><ErrorBox error={error} onRetry={reload} /></section>;
  const { h, animals, products } = data;
  const herd = h.herd.filter((x) => x.head_count > 0);
  return (
    <article className="herder-page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="herder-wide" src={coverFor(h.slug)} alt="" width="1600" height="560" />
      <div className="wrap">
        <header className="herder-head">
          <Avatar src={h.photo_url} name={h.display_name} size={128} />
          <div><h1>{h.display_name}</h1>
            <p><Icon name="location_on" size={20} />{[h.province, h.soum && `${h.soum} сум`, h.bag && `${h.bag}-р баг`].filter(Boolean).join(', ')}</p>
            <p>{h.rating ? <><Icon name="star_fill" size={20} className="star" />{h.rating} · {h.review_count} үнэлгээ</> : 'Үнэлгээ хараахан алга'}{h.has_vet_records && <span className="vet-note"><Icon name="verified_fill" size={20} className="vet" />Малын эмчийн бүртгэлтэй</span>}</p></div>
          <FavoriteButton kind="herder" id={h.id} name={h.display_name} />
        </header>
        <div className="herder-about">
          <p className="herder-story">{h.story}</p>
          {herd.length > 0 && <ul className="herd" aria-label="Сүргийн тоо">{herd.map((x) => <li key={x.species_code}><b>{x.head_count}</b>{SPECIES[x.species_code].mn.toLowerCase()}</li>)}</ul>}
        </div>

        <div className="block-head"><h2>Бүтээгдэхүүн</h2></div>
        {products.length ? <div className="items">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <Empty>Одоогоор зарж байгаа бүтээгдэхүүн алга.</Empty>}

        {animals.length > 0 && <><div className="block-head"><h2>Мал</h2></div><div className="items wide">{animals.map((a) => <ShopAnimalCard key={a.id} a={a} />)}</div></>}

        <div className="block-head"><h2>Худалдан авагчдын үнэлгээ</h2></div>
        {h.reviews.length ? <ul className="reviews">{h.reviews.map((r) => <li key={`${r.customer_name}${r.created_at}`}><div><b>{r.customer_name}</b><Stars n={r.rating} /><small>{date(r.created_at)}</small></div>{r.comment && <p>{r.comment}</p>}</li>)}</ul>
          : <Empty>Үнэлгээ алга. Захиалга тань дууссаны дараа <Link href="/shop/orders">захиалгын хуудаснаас</Link> үнэлж болно.</Empty>}
      </div>
    </article>
  );
}
