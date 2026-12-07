'use client';
import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { CUT_MAPS } from '@/lib/cuts';
import { SPECIES } from '@/lib/species';
import { fmt } from '@/lib/format';

const Dots = ({ n }) => (
  <span className="tdots" aria-label={`Зөөлөн байдал ${n}/5`}>
    {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}
  </span>
);

// Butcher-style line drawing: hover (or tap) a part of the animal to see what it is and how to cook it.
export default function CutsDiagram({ code, products = [] }) {
  const map = CUT_MAPS[code];
  const uid = useId().replace(/:/g, '');
  const box = useRef(null);
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [tip, setTip] = useState({ x: 0, y: 0 });
  if (!map) return null;

  const meat = products.filter((p) => p.category === 'meat' && p.species_code === code);
  const from = meat.length ? Math.min(...meat.map((p) => p.price_mnt)) : null;
  const byName = (n) => map.cuts.find((c) => c.mn === n);
  const activeName = hover || pinned;
  const active = activeName && byName(activeName);
  const move = (e) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setTip({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  // One label per cut name (the two shank zones share a name).
  const labels = map.cuts.filter((c, i) => map.cuts.findIndex((x) => x.mn === c.mn) === i || c.id === 'shank-h');

  return (
    <div className="cuts">
      <div className="cutsart" ref={box} onMouseMove={move} onMouseLeave={() => setHover(null)}>
        <svg viewBox="0 0 600 340" role="img" aria-label={`${map.title}: хэсэг бүр дээр очиж тайлбарыг үзнэ үү`}>
          <defs>
            <clipPath id={`clip-${uid}`}>
              <path d={map.body} />
              {map.tail && <path d={map.tail} />}
            </clipPath>
          </defs>
          <path d="M20,326 C160,334 440,334 580,326" className="ground" />
          <g clipPath={`url(#clip-${uid})`}>
            {map.cuts.map((c) => (
              <path key={c.id} d={c.d}
                className={`cut${activeName === c.mn ? ' on' : ''}${pinned === c.mn ? ' pin' : ''}`}
                tabIndex={0} role="button" aria-label={`${c.mn}: ${c.desc}`} aria-pressed={pinned === c.mn}
                onMouseEnter={() => setHover(c.mn)}
                onFocus={() => setHover(c.mn)} onBlur={() => setHover(null)}
                onClick={() => setPinned((p) => (p === c.mn ? null : c.mn))}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPinned((p) => (p === c.mn ? null : c.mn)); } }} />
            ))}
          </g>
          <path d={map.body} className="outline" />
          {map.tail && <path d={map.tail} className="outline" />}
          {map.extra.map((d, i) => <path key={i} d={d} className="line" />)}
          {map.eye && <circle cx={map.eye[0]} cy={map.eye[1]} r="3.2" className="eye" />}
          {labels.map((c) => (
            <text key={c.id} x={c.lx} y={c.ly} className={`clabel${activeName === c.mn ? ' on' : ''}`} textAnchor="middle">{c.mn.split(' (')[0]}</text>
          ))}
        </svg>
        {hover && active && (
          <div className="cuttip" style={{ left: tip.x, top: tip.y }} role="tooltip">
            <b>{active.mn}</b>
            <p>{active.desc}</p>
            <div className="tline"><Dots n={active.tender} /><span>{active.how}</span></div>
          </div>
        )}
      </div>

      <aside className="cutpanel" aria-live="polite">
        {active ? (
          <>
            <div className="eyebrow">{SPECIES[code]?.gen} мах</div>
            <h3>{active.mn}</h3>
            <p>{active.desc}</p>
            <div className="krow"><span>Зөөлөн</span><Dots n={active.tender} /></div>
            <div className="krow"><span>Болгох арга</span><b>{active.how}</b></div>
            <div className="dishes">{active.dishes.map((d) => <span key={d}>{d}</span>)}</div>
            {pinned && <button type="button" className="linkish" onClick={() => setPinned(null)}>Сонголтоо цуцлах</button>}
          </>
        ) : (
          <>
            <div className="eyebrow">Махны хөтөч</div>
            <h3>{map.title}</h3>
            <p>Зураг дээрх хэсэг бүр дээр хулганаа аваачвал (утсан дээр товшвол) аль хоолонд тохирох, хэр зөөлөн, яаж болгохыг харуулна.</p>
          </>
        )}
        <div className="cutcta">
          {from != null ? <div className="from"><small>Энэ малын мах</small><b>{fmt(from)}-аас</b></div> : <div className="from"><small>Мах</small><b>Малчдаас шууд</b></div>}
          <Link className="btn" href={`/shop/market?category=meat&species=${code}`}>Мах захиалах →</Link>
        </div>
      </aside>
    </div>
  );
}
