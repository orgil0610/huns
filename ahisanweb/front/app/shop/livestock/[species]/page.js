'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES } from '@/lib/species';
import { Badge, Empty, Loading, ErrorBox } from '@/components/ui';
import { HerderCard, ProductCard } from '@/components/cards';
import { ShopAnimalCard, sexMn } from '@/components/AnimalCard';
import CutsDiagram from '@/components/CutsDiagram';

const F0 = { sale: false, vaccinated: false, vet: false, stage: '', sex: '', breed: '', province: '' };

export default function SpeciesPage() {
  const { species: c } = useParams();
  const m = SPECIES[c];
  const [f, setF] = useState(F0);
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => setF(F0), [c]);
  const { data, error, loading, reload } = useApi(async () => {
    const [h, pub, p] = await Promise.all([api.herders({ species: c }), api.animals({ species: c }), api.products({ species: c })]);
    return { h: h.herders, pub: pub.animals, p: p.products };
  }, [c]);

  const calc = useMemo(() => {
    const all = data?.pub || [];
    const uniq = (k) => [...new Set(all.map((a) => a[k]).filter(Boolean))].sort();
    const shown = all.filter((a) =>
      (!f.sale || a.status === 'for_sale') && (!f.vaccinated || a.vaccination_status === 'up_to_date') && (!f.vet || a.vet_verified) &&
      (!f.stage || (f.stage === 'young') === a.is_young) && (!f.sex || a.sex === f.sex) && (!f.breed || a.breed === f.breed) &&
      (!f.province || a.herder_province === f.province))
      .sort((a, b) => (b.status === 'for_sale') - (a.status === 'for_sale') || (!!b.photo_url - !!a.photo_url)); // for sale first, then with photos
    return { all, shown, sexes: uniq('sex'), breeds: uniq('breed'), provinces: uniq('herder_province'), forSale: all.filter((a) => a.status === 'for_sale').length };
  }, [data, f]);

  if (!m) return <Empty>Ийм мал алга.</Empty>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const active = Object.values(f).some(Boolean);
  const Chips = ({ k, opts }) => (
    <div className="chips">{opts.map(([v, t]) => <button key={v} type="button" className={`fchip${f[k] === v ? ' on' : ''}`} onClick={() => setF({ ...f, [k]: v })}>{t}</button>)}</div>
  );

  return (
    <section>
      <Link href="/shop/livestock" className="small">‹ Таван хошуу мал</Link>
      <div className="row"><Badge code={c} size={52} /><h1 style={{ margin: 0 }}>{m.mn}</h1></div>

      <CutsDiagram code={c} products={data?.p || []} />

      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="split">
          <aside className="side" aria-label="Шүүлтүүр">
            <button className="btn ghost sm filter-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>Шүүлтүүр{active ? ' •' : ''}</button>
            <div className={`sidebody${showFilters ? ' open' : ''}`}>
              <div className="sidehead"><b>Шүүлтүүр</b>{active && <button className="linkish small" onClick={() => setF(F0)}>Арилгах</button>}</div>
              <fieldset className="fs"><legend>Зөвхөн</legend>
                <label className="check"><input type="checkbox" checked={f.sale} onChange={set('sale')} />Худалдаанд байгаа<span className="mute">{calc.forSale}</span></label>
                <label className="check"><input type="checkbox" checked={f.vaccinated} onChange={set('vaccinated')} /><span className="vi ok sm" aria-hidden="true">✓</span>Вакцинжсан</label>
                <label className="check"><input type="checkbox" checked={f.vet} onChange={set('vet')} /><span className="vi ver sm" aria-hidden="true">✓</span>Малын эмч баталсан</label>
              </fieldset>
              <fieldset className="fs"><legend>Нас</legend><Chips k="stage" opts={[['', 'Бүгд'], ['young', 'Төл (1 хүртэл)'], ['adult', 'Том']]} /></fieldset>
              {calc.sexes.length > 1 && <fieldset className="fs"><legend>Хүйс</legend><Chips k="sex" opts={[['', 'Бүгд'], ...calc.sexes.map((x) => [x, sexMn(x)])]} /></fieldset>}
              {calc.breeds.length > 1 && <label>Үүлдэр
                <select value={f.breed} onChange={set('breed')}><option value="">Бүгд</option>{calc.breeds.map((x) => <option key={x}>{x}</option>)}</select></label>}
              {calc.provinces.length > 1 && <label>Аймаг
                <select value={f.province} onChange={set('province')}><option value="">Бүгд</option>{calc.provinces.map((x) => <option key={x}>{x}</option>)}</select></label>}
            </div>
          </aside>
          <div className="main">
            <div className="resultbar"><h2 style={{ margin: 0 }}>Мал</h2><span className="mute">{calc.shown.length} / {calc.all.length} · {calc.forSale} нь худалдаанд</span></div>
            {calc.shown.length ? <div className="grid cards">{calc.shown.map((a) => <ShopAnimalCard key={a.id} a={a} />)}</div>
              : <Empty>{calc.all.length ? 'Шүүлтүүрт тохирох мал алга.' : `${m.gen} нийтэд нээлттэй бүртгэл одоогоор алга.`}</Empty>}
            <div className="sechead"><h2>{m.gen} бүтээгдэхүүн</h2><Link href={`/shop/market?species=${c}`}>Бүгдийг үзэх →</Link></div>
            {data.p.length ? <div className="grid" style={{ marginTop: 12 }}>{data.p.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <Empty>Бүтээгдэхүүн алга.</Empty>}
            <h2>{m.mn} малладаг малчид</h2>
            {data.h.length ? <div className="grid">{data.h.map((h) => <HerderCard key={h.id} h={h} />)}</div> : <Empty>Малчин алга.</Empty>}
          </div>
        </div>
      )}
    </section>
  );
}
