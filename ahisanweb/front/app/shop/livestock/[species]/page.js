'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES } from '@/lib/species';
import { Empty, Loading, ErrorBox } from '@/components/ui';
import { HerderCard, ProductCard } from '@/components/cards';
import { ShopAnimalCard, sexMn } from '@/components/AnimalCard';
import { FilterPanel, Select, Toggle } from '@/components/shop/filters';
import CutsDiagram from '@/components/CutsDiagram';
import Icon from '@/components/Icon';

const NO_FILTER = { sale: false, vaccinated: false, stage: '', sex: '', breed: '' };

function Animals({ all, kind }) {
  const [f, setF] = useState(NO_FILTER);
  const set = (key) => (value) => setF({ ...f, [key]: value });
  const choices = (key, text = (x) => x) => [...new Set(all.map((a) => a[key]).filter(Boolean))].sort().map((x) => [x, text(x)]);
  const shown = all
    .filter((a) => (!f.sale || a.status === 'for_sale') && (!f.vaccinated || a.vaccination_status === 'up_to_date')
      && (!f.stage || (f.stage === 'young') === a.is_young) && (!f.sex || a.sex === f.sex) && (!f.breed || a.breed === f.breed))
    .sort((a, b) => (b.status === 'for_sale') - (a.status === 'for_sale'));
  if (!all.length) return <Empty>{kind.gen} нийтэд нээлттэй бүртгэл одоогоор алга.</Empty>;
  return <>
    {all.length > 3 && <FilterPanel active={Object.values(f).filter(Boolean).length} onClear={() => setF(NO_FILTER)}>
      <Select label="Нас" value={f.stage} onChange={set('stage')} options={[['', 'Бүх нас'], ['young', 'Нэг хүртэлх төл'], ['adult', 'Том мал']]} />
      <Select label="Хүйс" value={f.sex} onChange={set('sex')} options={[['', 'Бүгд'], ...choices('sex', sexMn)]} />
      <Select label="Үүлдэр" value={f.breed} onChange={set('breed')} options={[['', 'Бүх үүлдэр'], ...choices('breed')]} />
      <Toggle checked={f.sale} onChange={set('sale')}>Зарж байгаа</Toggle>
      <Toggle checked={f.vaccinated} onChange={set('vaccinated')}>Вакцинжсан</Toggle>
    </FilterPanel>}
    {shown.length ? <div className="items wide">{shown.map((a) => <ShopAnimalCard key={a.id} a={a} />)}</div> : <Empty>Шүүлтүүрт тохирох мал алга.</Empty>}
  </>;
}

export default function SpeciesPage() {
  const { species: c } = useParams();
  const kind = SPECIES[c];
  const { data, error, loading, reload } = useApi(async () => {
    const [h, a, p] = await Promise.all([api.herders({ species: c }), api.animals({ species: c }), api.products({ species: c })]);
    return { herders: h.herders, animals: a.animals, products: p.products };
  }, [c]);
  if (!kind) return <section className="wrap page"><Empty>Ийм мал алга.</Empty></section>;
  return (
    <section className="wrap page">
      <nav className="crumbs" aria-label="Байршил"><Link href="/shop/livestock">Таван хошуу мал</Link></nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header className="kind-head"><img src={`/photos/${c}.webp`} alt="" width="640" height="640" /><div><h1>{kind.mn}</h1>{data && <p>{data.herders.length} малчин · {data.products.length} бүтээгдэхүүн</p>}</div></header>
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <>
        {data.products.length > 0 && <><div className="block-head first"><h2>{kind.gen} бүтээгдэхүүн</h2><Link href={`/shop/market?species=${c}`}>Бүгдийг үзэх<Icon name="arrow_forward" size={20} /></Link></div>
          <div className="items">{data.products.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div></>}
        <div className="block-head"><h2>Махны хөтөч</h2></div>
        <CutsDiagram code={c} products={data.products} />
        <div className="block-head"><h2>{kind.mn} малладаг малчид</h2></div>
        {data.herders.length ? <div className="herders">{data.herders.map((h) => <HerderCard key={h.id} h={h} />)}</div> : <Empty>Малчин алга.</Empty>}
        <div className="block-head"><h2>Бүртгэлтэй мал</h2></div>
        <Animals key={c} all={data.animals} kind={kind} />
      </>}
    </section>
  );
}
