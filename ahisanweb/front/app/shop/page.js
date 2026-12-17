'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES, CODES } from '@/lib/species';
import { Loading, ErrorBox } from '@/components/ui';
import { HerderCard, ProductCard } from '@/components/cards';
import { Choices } from '@/components/shop/filters';
import CutsDiagram from '@/components/CutsDiagram';
import Icon from '@/components/Icon';

const FACTS = [
  ['storefront', 'Малчнаас шууд', 'Дундын зуучлагчгүй, үнийг малчин өөрөө тогтооно.'],
  ['verified', 'Бүртгэл нь нээлттэй', 'Малын жин, вакцин, зургийг өөрөө үзнэ.'],
  ['local_shipping', 'Очиж авах эсвэл хүргүүлэх', 'Аль нь болохыг бүтээгдэхүүн бүр дээр бичсэн.'],
];

export default function Home() {
  const [cut, setCut] = useState('cattle');
  const { data, error, loading, reload } = useApi(async () => {
    const [h, p] = await Promise.all([api.herders(), api.products({ inStock: 'true' })]);
    return { herders: h.herders, products: p.products };
  }, []);
  return (
    <div className="home">
      <section className="hero-photo">
        <picture>
          <source media="(max-width: 700px)" srcSet="/photos/hero-small.webp" width="900" height="1100" />
          <img src="/photos/hero.webp" alt="" width="1920" height="900" fetchPriority="high" />
        </picture>
        <div className="wrap">
          <h1>Малчнаа таньж, махаа сонго</h1>
          <p>Мах, цагаан идээ, ноолуурыг бэлчээрийн малаа өөрөө маллаж буй айлаас шууд аваарай.</p>
          <div className="row"><Link className="btn big light" href="/shop/market">Бүтээгдэхүүн үзэх</Link><Link className="btn big on-photo" href="/shop/herders">Малчидтай танилцах</Link></div>
        </div>
      </section>

      <ul className="wrap promises">{FACTS.map(([icon, title, text]) => <li key={title}><Icon name={icon} size={30} /><div><b>{title}</b><span>{text}</span></div></li>)}</ul>

      <section className="wrap">
        <div className="block-head"><h2>Малын төрлөөр</h2></div>
        <div className="kinds">{CODES.map((c) => (
          <Link key={c} href={`/shop/livestock/${c}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/photos/${c}.webp`} alt="" width="640" height="640" loading="lazy" /><b>{SPECIES[c].mn}</b>
          </Link>))}</div>
      </section>

      {loading && !data ? <div className="wrap"><Loading /></div> : error ? <div className="wrap"><ErrorBox error={error} onRetry={reload} /></div> : (
        <>
          <section className="wrap">
            <div className="block-head"><h2>Шинээр нэмэгдсэн</h2><Link href="/shop/market">Бүгдийг үзэх<Icon name="arrow_forward" size={20} /></Link></div>
            <div className="items">{data.products.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>

          <section className="story">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/story.webp" alt="Гэрийн дээвэр дээр нар салхинд хатааж буй ааруул" width="1100" height="820" loading="lazy" />
            <div><h2>Хэн, хаана бэлтгэснийг нь мэдэж авна</h2>
              <p>Бүтээгдэхүүн бүрийн ард нэг айл бий. Ямар мал малладаг, хаана нутагладаг, өмнөх худалдан авагчид юу гэснийг малчны хуудаснаас хараарай.</p>
              <Link className="btn" href="/shop/herders">Малчид үзэх</Link></div>
          </section>

          <section className="wrap">
            <div className="block-head"><h2>Манай малчид</h2><Link href="/shop/herders">Бүгдийг үзэх<Icon name="arrow_forward" size={20} /></Link></div>
            <div className="herders">{data.herders.slice(0, 3).map((h) => <HerderCard key={h.id} h={h} />)}</div>
          </section>

          <section className="wrap">
            <div className="block-head"><h2>Махны хөтөч</h2></div>
            <Choices label="Мал сонгох" options={CODES.map((c) => [c, SPECIES[c].mn])} value={cut} onChange={setCut} />
            <CutsDiagram code={cut} products={data.products} />
          </section>
        </>
      )}

      <section className="band">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/band.webp" alt="" width="1920" height="720" loading="lazy" />
        <div className="wrap"><h2>Та малчин уу?</h2><p>Мал, бүтээгдэхүүнээ бүртгээд худалдан авагчдад өөрөө зараарай.</p>
          <Link className="btn big light" href="/login?role=herder&mode=register">Малчнаар бүртгүүлэх</Link></div>
      </section>
    </div>
  );
}
