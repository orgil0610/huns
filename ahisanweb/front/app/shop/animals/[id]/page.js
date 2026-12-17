'use client';
import Link from 'next/link';
import { useRouteParam } from '@/lib/useRouteParams';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ageText, date, VSTATUS } from '@/lib/format';
import { Loading, ErrorBox, Photo, Pill, Tick } from '@/components/ui';
import { sexMn } from '@/components/AnimalCard';

export default function PublicAnimal() {
  const id = useRouteParam('id');
  const { data, error, loading, reload } = useApi(() => api.animal(id), [id]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const a = data.animal, max = Math.max(...a.weights.map((w) => Number(w.weight_kg)), 1);
  const vaccinated = a.vaccination_status === 'up_to_date';
  const vaxText = { up_to_date: `Вакцинжсан${a.last_vaccinated_on ? ` · сүүлд ${date(a.last_vaccinated_on)}` : ''}`, upcoming: 'Вакцин хийгдээгүй', overdue: 'Вакцин хоцорсон', no_record: 'Вакцины бүртгэлгүй' }[a.vaccination_status];
  return (
    <section>
      <Link href={`/shop/livestock/${a.species_code}`} className="small">‹ Буцах</Link>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <div className="card"><Photo label={a.tag} ratio="4/3" src={a.photos[a.photos.length - 1]?.url} code={a.species_code} />
          {a.photos.length > 1 && (
            <div className="gallery" aria-label="Өсөлтийн зургууд">
              {[...a.photos].reverse().slice(1, 7).map((p) => (
                <div key={p.id} className="gitem"><Photo label={p.caption || date(p.taken_on)} ratio="1/1" src={p.url} /><span>{date(p.taken_on)}</span></div>
              ))}
            </div>
          )}
          <h1>{a.tag}</h1>
          <div className="mute">{sexMn(a.sex)} · {a.breed} · {ageText(a.age_months)}</div>
          <div>Малчин: <Link href={`/shop/herders/${a.herder_slug}`}><b>{a.herder_name}</b></Link>{a.herder_province ? ` · ${a.herder_province}` : ''}</div>
          {a.status === 'for_sale' && <div><Pill k="gold">Худалдаанд буй амьд мал</Pill></div>}</div>
        <div className="card"><h3>Товч мэдээлэл</h3>
          <div className="glance"><Tick ok={vaccinated} /><span>{vaxText}</span></div>
          <div className="glance"><Tick ok={a.vet_verified} /><span>{a.vet_verified ? 'Малын эмч баталгаажуулсан' : 'Малын эмч баталгаажуулаагүй'}</span></div>
          <div className="glance"><Tick ok={a.status === 'for_sale'} /><span>{a.status === 'for_sale' ? 'Одоо худалдаанд байна' : 'Одоогоор худалдаанд гараагүй'}</span></div>
          <div className="glance"><Tick ok={a.latest_weight_kg != null} /><span>{a.latest_weight_kg != null ? `Сүүлийн жин ${a.latest_weight_kg} кг` : 'Жин бүртгээгүй'}</span></div>
          <div className="alert note" style={{ marginTop: 6 }}>{a.status === 'for_sale' ? 'Сонирхож байна уу? Малчны хуудсанд орж байршил, бусад мэдээллийг нь үзээрэй.' : 'Энэ мал одоогоор худалдаанд гараагүй. Малчны бусад мал, бүтээгдэхүүнийг үзэж болно.'}</div>
          <Link className="btn" href={`/shop/herders/${a.herder_slug}`}>{a.herder_name}-ийн хуудас</Link></div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 16 }}>
        <div className="card"><h3>Жингийн бүртгэл</h3><div className="bars">{a.weights.map((w) => <div key={w.id}><b>{w.weight_kg}</b><i style={{ height: `${(w.weight_kg / max) * 130}px` }} /><span className="mute">{date(w.recorded_on).slice(5)}</span></div>)}</div></div>
        <div className="card"><h3>Вакцины бүртгэл</h3>
          <div className="alert ver">Зөвхөн “Эмч баталсан” бүртгэлийг малын эмч баталгаажуулсан. “Малчин оруулсан” нь малчны өөрийн бүртгэл бөгөөд албан ёсны гэрчилгээ биш.</div>
          {a.vaccinations.length === 0 ? <span className="mute">Вакцин бүртгээгүй.</span> : a.vaccinations.map((v) => (
            <div className="row between" key={v.id}><span>{v.vaccine} · {date(v.administered_on || v.due_on)}</span>
              <span className="row tight"><Pill k={VSTATUS[v.status][1]}>{VSTATUS[v.status][0]}</Pill><Pill k={v.verified_by_vet ? 'ver' : ''}>{v.verified_by_vet ? `Эмч баталсан${v.verified_by ? ` (${v.verified_by})` : ''}` : 'Малчин оруулсан'}</Pill></span></div>))}</div>
      </div>
    </section>
  );
}
