'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { date } from '@/lib/format';
import { Loading, ErrorBox, Pill, Empty } from '@/components/ui';
import SpeciesCard, { keptSpecies } from '@/components/SpeciesCard';
import AddSpecies from '@/components/AddSpecies';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => api.dashboard(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const kept = keptSpecies(data.species);
  const overdue = data.species.reduce((s, x) => s + x.vax_overdue, 0);
  return (
    <section>
      <h1>Сайн байна уу, {user?.full_name}</h1>
      <div className="tiles">
        <div className="tile"><b>{data.total_head}</b>Нийт мал</div>
        <Link href="/herder/orders" className="tile" style={{ textDecoration: 'none' }}><b>{data.open_orders}</b>Шинэ захиалга</Link>
        <Link href="/herder/products" className="tile" style={{ textDecoration: 'none' }}><b>{data.active_listings}</b>Зарж буй бүтээгдэхүүн</Link>
        <Link href="/herder/health" className={`tile${overdue ? ' bad' : ''}`} style={{ textDecoration: 'none' }}><b>{overdue}</b>Хоцорсон вакцин</Link>
      </div>
      <h2>Миний мал</h2>
      {kept.length ? <div className="grid five">{kept.map((s) => <SpeciesCard key={s.species_code} s={s} />)}</div>
        : <Empty>Одоогоор мал бүртгээгүй байна. Доороос малынхаа төрлийг нэмнэ үү.</Empty>}
      <AddSpecies kept={kept.map((s) => s.species_code)} onAdded={reload} />
      <h2>Вакцины сануулга</h2>
      <div className="card">
        {data.vaccination_reminders.length === 0 ? <span className="mute">Одоогоор сануулга алга.</span> : data.vaccination_reminders.map((v) => (
          <div className="row between" key={v.id}><span><b>{v.tag}</b> · {v.vaccine} · {date(v.due_on)}</span><Pill k={v.overdue ? 'bad' : 'warn'}>{v.overdue ? 'Хоцорсон' : 'Удахгүй'}</Pill></div>
        ))}
      </div>
    </section>
  );
}
