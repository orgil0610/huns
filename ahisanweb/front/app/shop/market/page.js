'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useDebounced } from '@/lib/useApi';
import { CODES, SPECIES } from '@/lib/species';
import { Empty, Loading, ErrorBox } from '@/components/ui';
import { ProductCard, CATEGORY_MN } from '@/components/cards';
import { ShopAnimalCard } from '@/components/AnimalCard';
import { FilterPanel, Select, Toggle } from '@/components/shop/filters';

const KEYS = ['q', 'category', 'species', 'herder', 'province', 'maxPrice', 'inStock', 'sort'];

// The address holds the filters: a filtered list can be shared, reloaded, and reached from the menu or the search box.
function Market() {
  const router = useRouter(), params = useSearchParams();
  const f = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? '']));
  const change = (next) => {
    const kept = Object.entries({ ...f, ...next }).filter(([, v]) => v);
    router.replace(kept.length ? `/shop/market?${new URLSearchParams(kept)}` : '/shop/market', { scroll: false });
  };

  // Typing a price waits a moment before it becomes a filter.
  const [price, setPrice] = useState(f.maxPrice);
  const settled = useDebounced(price, 500);
  useEffect(() => setPrice(f.maxPrice), [f.maxPrice]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a settled price may change the address
  useEffect(() => { if (settled === price && settled !== f.maxPrice) change({ maxPrice: settled }); }, [settled]);

  const herders = useApi(() => api.herders(), []).data?.herders ?? [];
  const { data, error, loading, reload } = useApi(async () => {
    const [p, live] = await Promise.all([
      api.products(f),
      f.category || f.q ? { animals: [] } : api.animals({ forSale: 'true', species: f.species, herder: f.herder }),
    ]);
    return { products: p.products, live: live.animals };
  }, [params.toString()]);

  const provinces = [...new Set(herders.map((h) => h.province))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'mn'));
  const active = ['category', 'species', 'herder', 'province', 'maxPrice', 'inStock'].filter((k) => f[k]).length;
  const title = f.q ? `${f.q}: хайлтын үр дүн` : f.category ? CATEGORY_MN[f.category] ?? 'Бүтээгдэхүүн' : 'Бүх бүтээгдэхүүн';

  return (
    <section className="wrap page">
      <h1>{title}</h1>
      <FilterPanel active={active} onClear={() => router.replace(f.q ? `/shop/market?${new URLSearchParams({ q: f.q })}` : '/shop/market', { scroll: false })}>
        <Select label="Ангилал" value={f.category} onChange={(category) => change({ category })} options={[['', 'Бүгд'], ...Object.entries(CATEGORY_MN)]} />
        <Select label="Мал" value={f.species} onChange={(species) => change({ species })} options={[['', 'Бүх мал'], ...CODES.map((c) => [c, SPECIES[c].mn])]} />
        <Select label="Аймаг" value={f.province} onChange={(province) => change({ province })} options={[['', 'Бүх аймаг'], ...provinces.map((p) => [p, p])]} />
        <Select label="Малчин" value={f.herder} onChange={(herder) => change({ herder })} options={[['', 'Бүх малчин'], ...herders.map((h) => [h.slug, h.display_name])]} />
        <label className="field"><span>Дээд үнэ, ₮</span><input type="number" min="1" step="1000" inputMode="numeric" placeholder="50000" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <Select label="Эрэмбэ" value={f.sort} onChange={(sort) => change({ sort })} options={[['', 'Шинэ нь эхэнд'], ['price_asc', 'Хямд нь эхэнд']]} />
        <Toggle checked={!!f.inStock} onChange={(on) => change({ inStock: on ? 'true' : '' })}>Дууссаныг нуух</Toggle>
      </FilterPanel>

      {!data && loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && (
        <div aria-busy={loading} className="results">
          <p className="result-count" role="status">{data.products.length} бүтээгдэхүүн</p>
          {data.products.length ? <div className="items">{data.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            : <Empty>Тохирох бүтээгдэхүүн олдсонгүй. Шүүлтүүрээ цөөлөөд үзээрэй.</Empty>}
          {data.live.length > 0 && <>
            <div className="block-head"><h2>Зарж байгаа амьд мал</h2></div>
            <div className="items wide">{data.live.map((a) => <ShopAnimalCard key={a.id} a={a} />)}</div></>}
        </div>
      )}
    </section>
  );
}
export default function MarketPage() { return <Suspense fallback={<section className="wrap page"><Loading /></section>}><Market /></Suspense>; }
