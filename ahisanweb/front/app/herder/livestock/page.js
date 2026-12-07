'use client';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { Loading, ErrorBox, Empty } from '@/components/ui';
import SpeciesCard, { keptSpecies } from '@/components/SpeciesCard';
import AddSpecies from '@/components/AddSpecies';

export default function Livestock() {
  const { data, error, loading, reload } = useApi(() => api.dashboard(), []);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const kept = keptSpecies(data.species);
  return (
    <section>
      <h1>Миний мал</h1>
      <p className="mute">Малын төрлөө сонгоод бүртгэл, зураг, жин, вакцинаа хөтөлнө.</p>
      {kept.length ? <div className="grid five">{kept.map((s) => <SpeciesCard key={s.species_code} s={s} />)}</div>
        : <Empty>Одоогоор мал бүртгээгүй байна.</Empty>}
      <AddSpecies kept={kept.map((s) => s.species_code)} onAdded={reload} />
    </section>
  );
}
