'use client';
import { useState } from 'react';
import { assetUrl } from '@/lib/api';
import { Photo } from '@/components/ui';

// Product page photos: one big picture (the cover first) with arrows and a row of thumbnails underneath.
export default function ProductGallery({ images, name, code }) {
  const list = images?.length ? images : [];
  const [i, setI] = useState(0);
  if (!list.length) return <Photo label={name} ratio="4/3" code={code} />;
  const n = list.length, cur = Math.min(i, n - 1);
  const go = (d) => setI((cur + d + n) % n);
  return (
    <div className="pgallery" onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}>
      <div className="pmain">
        <Photo key={list[cur].id} label={`${name} — зураг ${cur + 1}/${n}`} ratio="4/3" src={list[cur].url} code={code} />
        {n > 1 && <>
          <button type="button" className="parrow l" onClick={() => go(-1)} aria-label="Өмнөх зураг">‹</button>
          <button type="button" className="parrow r" onClick={() => go(1)} aria-label="Дараагийн зураг">›</button>
          <span className="pcount">{cur + 1} / {n}</span>
        </>}
      </div>
      {n > 1 && (
        <div className="pthumbs" role="tablist" aria-label="Бүтээгдэхүүний зургууд">
          {list.map((im, j) => (
            <button key={im.id} type="button" role="tab" aria-selected={j === cur} className={j === cur ? 'on' : ''} onClick={() => setI(j)} aria-label={`Зураг ${j + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetUrl(im.url)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
