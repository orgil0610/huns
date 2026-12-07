'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES, CODES } from '@/lib/species';
import { Badge, Loading, ErrorBox, Photo } from '@/components/ui';

export default function Livestock() {
  const { data, error, loading, reload } = useApi(async () => {
    const [p, a, ...h] = await Promise.all([api.products(), api.animals(), ...CODES.map((c) => api.herders({ species: c }))]);
    return { products: p.products, animals: a.animals, herders: h.map((x) => x.herders.length) };
  }, []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <section>
      <h1>Таван хошуу мал</h1>
      <p className="mute">Монгол малчдын амьдралын гол тулгуур таван төрлийн мал.</p>
      <div className="grid">{CODES.map((c, i) => {
        const np = data.products.filter((p) => p.species_code === c).length;
        const mine = data.animals.filter((a) => a.species_code === c);
        const nl = mine.filter((a) => a.status === 'for_sale').length;
        const cover = mine.find((a) => a.photo_url)?.photo_url; // a real herder photo when one exists
        return (
          <Link key={c} href={`/shop/livestock/${c}`} className="pcard">
            <div className="pmedia"><Photo label={SPECIES[c].mn} ratio="16/10" src={cover} code={c} />{nl > 0 && <span className="chip gold">{nl} худалдаанд</span>}</div>
            <div className="pbody"><div className="row"><Badge code={c} size={40} /><div><h3>{SPECIES[c].mn}</h3>
              <span className="small mute">{data.herders[i]} малчин · {np} бүтээгдэхүүн</span></div></div>
              <span className="go">Мах, бүтээгдэхүүн үзэх →</span></div>
          </Link>);
      })}</div>
    </section>
  );
}
