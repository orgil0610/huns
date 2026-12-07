'use client';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { SPECIES, CODES } from '@/lib/species';
import { Loading, ErrorBox } from '@/components/ui';

export default function Insights() {
  const { data, error, loading, reload } = useApi(async () => ({ ...(await api.insights()), dash: await api.dashboard() }), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const yrs = data.herd_by_year, last = yrs[yrs.length - 1];
  const min = Math.min(...yrs.map((y) => y.total_head)) - 20, max = Math.max(...yrs.map((y) => y.total_head));
  const cov = (c) => { const r = data.vaccination_coverage.find((x) => x.species_code === c); return r ? Math.round((r.up_to_date / r.recorded) * 100) : 0; };
  // Only animals this herder keeps (no "Sheep 0%" rows for a cattle-only herder).
  const kept = CODES.filter((c) => data.dash.species.some((s) => s.species_code === c && (s.head_count > 0 || s.recorded > 0)));
  const gr = (c) => data.weight_growth.find((x) => x.species_code === c)?.growth_pct;
  return (
    <section>
      <h1>Сүргийн тайлан</h1>
      <div className="tiles">
        <div className="tile"><b>{data.dash.total_head}</b>Нийт мал</div>
        {last && [['төл', last.births], ['худалдаж авсан', last.purchases], ['зарсан', last.sales], ['хорогдол', last.losses]].map(([l, n]) => <div className="tile" key={l}><b>{n}</b>{last.year} оны {l}</div>)}
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 16 }}>
        <div className="card"><h3>Сүргийн тоо жилээр</h3>
          {yrs.length === 0 ? <span className="mute">Жилийн бүртгэл алга.</span> : <div className="bars">{yrs.map((y) => <div key={y.year}><b>{y.total_head}</b><i style={{ height: `${((y.total_head - min) / (max - min || 1)) * 130 + 20}px` }} /><span className="mute">{y.year}</span></div>)}</div>}</div>
        <div className="card"><h3>Вакцины хамрагдалт</h3>
          {kept.map((c) => <div key={c}><div className="row between small"><span>{SPECIES[c].mn}</span><b>{cov(c)}%</b></div><div className="track"><i style={{ width: `${cov(c)}%` }} /></div></div>)}
          <span className="small mute">Бүртгэлтэй малын хэдэн хувь нь вакцинжсан бэ.</span></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}><h3>Жингийн дундаж өсөлт (анхны болон сүүлийн бүртгэл)</h3>
        {kept.map((c) => <div className="row between" key={c}><span>{SPECIES[c].mn}</span><b>{gr(c) == null ? 'Мэдээлэл алга' : `+${gr(c)}%`}</b></div>)}</div>
    </section>
  );
}
