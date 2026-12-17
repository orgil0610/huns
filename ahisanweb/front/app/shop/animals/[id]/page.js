'use client';
import Link from 'next/link';
import { useRouteParam } from '@/lib/useRouteParams';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ageText, date, VSTATUS } from '@/lib/format';
import { SPECIES } from '@/lib/species';
import { Empty, Loading, ErrorBox, Pill, VaxIcon, vaxLabel } from '@/components/ui';
import { sexMn, purposeMn } from '@/components/AnimalCard';
import ProductGallery from '@/components/ProductGallery';
import Icon from '@/components/Icon';

export default function PublicAnimal() {
  const id = useRouteParam('id');
  const { data, error, loading, reload } = useApi(() => api.animal(id), [id]);
  if (loading && !data) return <section className="wrap page"><Loading /></section>;
  if (error) return <section className="wrap page"><ErrorBox error={error} onRetry={reload} /></section>;
  const a = data.animal, kind = SPECIES[a.species_code], name = `${a.breed} ${kind.mn.toLowerCase()}`;
  const heaviest = Math.max(...a.weights.map((w) => Number(w.weight_kg)), 1);
  const facts = [['Код', a.tag], ['Хүйс', sexMn(a.sex)], ['Нас', ageText(a.age_months)], ['Жин', a.latest_weight_kg != null && `${Number(a.latest_weight_kg)} кг`], ['Зориулалт', purposeMn(a.purpose)]].filter(([, v]) => v);
  return (
    <section className="wrap page">
      <nav className="crumbs" aria-label="Байршил"><Link href="/shop/livestock">Таван хошуу мал</Link><Icon name="chevron_right" size={18} /><Link href={`/shop/livestock/${a.species_code}`}>{kind.mn}</Link></nav>
      <div className="product">
        <ProductGallery key={a.id} images={[...a.photos].reverse()} name={name} code={a.species_code} />
        <div className="buy">
          <div className="buy-title"><h1>{name}</h1>{a.status === 'for_sale' && <Pill k="warn">Зарж байна</Pill>}</div>
          <dl className="spec">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="with-icon"><VaxIcon a={a} size={24} />{vaxLabel(a)}{a.last_vaccinated_on && `, сүүлд ${date(a.last_vaccinated_on)}`}</p>
          {a.production_note && <p>{a.production_note}</p>}
          <Link className="btn big block" href={`/shop/herders/${a.herder_slug}`}>{a.herder_name}: малчны хуудас</Link>
        </div>
      </div>
      <div className="two">
        <div><div className="block-head"><h2>Жин</h2></div>
          {a.weights.length ? <ol className="weights">{a.weights.map((w) => <li key={w.id}><b>{Number(w.weight_kg)} кг</b><i style={{ height: `${(w.weight_kg / heaviest) * 130}px` }} /><span>{date(w.recorded_on).slice(0, 7)}</span></li>)}</ol> : <Empty>Жин бүртгээгүй.</Empty>}</div>
        <div><div className="block-head"><h2>Вакцин</h2></div>
          {a.vaccinations.length ? <ul className="lines">{a.vaccinations.map((v) => <li key={v.id}><span><b>{v.vaccine}</b><small>{date(v.administered_on || v.due_on)}</small></span><span><Pill k={VSTATUS[v.status][1]}>{VSTATUS[v.status][0]}</Pill><Pill k={v.verified_by_vet ? 'ver' : ''}>{v.verified_by_vet ? 'Эмч баталсан' : 'Малчин оруулсан'}</Pill></span></li>)}</ul> : <Empty>Вакцин бүртгээгүй.</Empty>}
          <p className="hint">Зөвхөн эмч баталсан бүртгэлийг малын эмч шалгасан. Бусад нь малчны өөрийн тэмдэглэл.</p></div>
      </div>
    </section>
  );
}
