import Link from 'next/link';
import { SPECIES } from '@/lib/species';
import { Badge } from '@/components/ui';

// Herder dashboard card: one big number and only the facts that are not zero.
export default function SpeciesCard({ s }) {
  const m = SPECIES[s.species_code];
  const facts = [
    s.females > 0 && ['', `${s.females} эм`],
    s.males > 0 && ['', `${s.males} эр`],
    s.young > 0 && ['', `${s.young} төл`],
    s.vax_overdue > 0 && ['bad', `${s.vax_overdue} вакцин хоцорсон`],
    s.vax_upcoming > 0 && ['warn', `${s.vax_upcoming} вакцин ойртсон`],
  ].filter(Boolean);
  return (
    <Link className="spcard" href={`/herder/livestock/${s.species_code}`}>
      <div className="head"><Badge code={s.species_code} size={46} /><h3>{m.mn}</h3></div>
      <div className="count">{s.head_count || s.recorded}<small>толгой</small></div>
      {s.recorded > 0 && s.recorded !== s.head_count && <div className="mute small">{s.recorded} нь бүртгэлтэй</div>}
      {facts.length > 0 && <div className="facts">{facts.map(([k, t]) => <span key={t} className="tag" style={k === 'bad' ? { background: 'var(--bad)', color: 'var(--badink)' } : k === 'warn' ? { background: 'var(--warn)', color: 'var(--warnink)' } : undefined}>{t}</span>)}</div>}
      <span className="btn block">Нээх</span>
    </Link>
  );
}

// Which species a herder actually keeps: a herd count above zero or at least one registered animal.
// A herder with only cattle sees only cattle (no "Sheep 0, Goat 0").
export const keptSpecies = (list = []) => list.filter((s) => s.head_count > 0 || s.recorded > 0);
