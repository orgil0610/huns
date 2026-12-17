'use client';
import { useState } from 'react';
import { assetUrl } from '@/lib/api';
import { Photo } from '@/components/ui';
import Icon from '@/components/Icon';

// One big picture (the cover first) and a row of small ones under it.
export default function ProductGallery({ images, name, code }) {
  const [at, setAt] = useState(0);
  if (!images?.length) return <div className="gallery-big"><Photo label={name} ratio="1/1" code={code} /></div>;
  const n = images.length, current = Math.min(at, n - 1);
  const go = (step) => setAt((current + step + n) % n);
  return (
    <div className="gallery-big" onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}>
      <div className="gallery-main">
        <Photo key={images[current].id} label={`${name}, зураг ${current + 1}`} ratio="1/1" src={images[current].url} code={code} />
        {n > 1 && <>
          <button type="button" className="round left" onClick={() => go(-1)} aria-label="Өмнөх зураг"><Icon name="chevron_left" /></button>
          <button type="button" className="round right" onClick={() => go(1)} aria-label="Дараагийн зураг"><Icon name="chevron_right" /></button>
        </>}
      </div>
      {n > 1 && <div className="gallery-small">{images.map((image, i) => (
        <button key={image.id} type="button" aria-pressed={i === current} onClick={() => setAt(i)} aria-label={`Зураг ${i + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assetUrl(image.url)} alt="" loading="lazy" />
        </button>))}</div>}
    </div>
  );
}
