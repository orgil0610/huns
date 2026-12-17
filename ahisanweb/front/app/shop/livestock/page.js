'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES, CODES } from '@/lib/species';

export default function Livestock() {
  // The photos and links work without the numbers, so a failed request only leaves the numbers out.
  const { data } = useApi(async () => {
    const [p, h] = await Promise.all([api.products(), api.herders()]);
    return { products: p.products, herders: h.herders };
  }, []);
  const numbers = (c) => data && `${data.herders.filter((h) => h.species.includes(c)).length} малчин · ${data.products.filter((p) => p.species_code === c).length} бүтээгдэхүүн`;
  return (
    <section className="wrap page">
      <h1>Таван хошуу мал</h1>
      <p className="lead">Малаа сонгоод мах, бүтээгдэхүүн, малладаг малчдыг нь үзээрэй.</p>
      <div className="kinds big">{CODES.map((c) => (
        <Link key={c} href={`/shop/livestock/${c}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/photos/${c}.webp`} alt="" width="640" height="640" /><b>{SPECIES[c].mn}<small>{numbers(c) || '\u00a0'}</small></b>
        </Link>))}</div>
    </section>
  );
}
