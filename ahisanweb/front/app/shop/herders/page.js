'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { CODES, SPECIES } from '@/lib/species';
import { Empty, Loading, ErrorBox } from '@/components/ui';
import { HerderCard } from '@/components/cards';
import { Choices } from '@/components/shop/filters';

export default function Herders() {
  const [kind, setKind] = useState('');
  const { data, error, loading, reload } = useApi(() => api.herders(), []);
  const shown = (data?.herders ?? []).filter((h) => !kind || h.species.includes(kind));
  return (
    <section className="wrap page">
      <h1>Малчид</h1>
      <p className="lead">Хаана нутагладаг, ямар мал малладаг, юу зардгийг нь хараад сонгоорой.</p>
      <Choices label="Ямар мал малладаг" options={[['', 'Бүгд'], ...CODES.map((c) => [c, SPECIES[c].mn])]} value={kind} onChange={setKind} />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} />
        : shown.length ? <div className="herders">{shown.map((h) => <HerderCard key={h.id} h={h} />)}</div> : <Empty>{SPECIES[kind]?.mn} малладаг малчин одоогоор алга.</Empty>}
    </section>
  );
}
