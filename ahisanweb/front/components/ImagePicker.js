'use client';
import { useRef, useState } from 'react';
import { filesToDataUrls } from '@/lib/image';
import Icon from '@/components/Icon';

// Picks several photos for a new product. The order is the order they were added: the first one is the cover.
// value: list of data URLs; onChange(newList).
export default function ImagePicker({ value, onChange, max = 8 }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const room = max - value.length;

  const add = async (fileList) => {
    const files = [...(fileList || [])];
    if (!files.length) return;
    setErr('');
    if (files.length > room) setErr(`Хамгийн ихдээ ${max} зураг. Эхний ${room}-ийг нэмлээ.`);
    setBusy(true);
    try { onChange([...value, ...(await filesToDataUrls(files.slice(0, room)))]); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const remove = (i) => onChange(value.filter((_, j) => j !== i));
  const first = (i) => onChange([value[i], ...value.filter((_, j) => j !== i)]);

  return (
    <div className="picker">
      {value.length > 0 && (
        <div className="gallery">
          {value.map((src, i) => (
            <div key={i} className={`gitem${i === 0 ? ' latest' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="photo" src={src} alt={`Зураг ${i + 1}`} style={{ aspectRatio: '1/1' }} />
              {i === 0 ? <em>Нүүр зураг</em> : <span><button type="button" className="mini" onClick={() => first(i)}>Нүүр болгох</button></span>}
              <button type="button" onClick={() => remove(i)} aria-label={`${i + 1}-р зургийг хасах`}>×</button>
            </div>
          ))}
        </div>
      )}
      {room > 0 && (
        <div className={`drop${over ? ' over' : ''}`} role="button" tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
          <Icon name="photo_camera" size={30} />
          {busy ? 'Зураг бэлдэж байна…' : value.length ? 'Дахин зураг нэмэх' : 'Бүтээгдэхүүний зураг сонгох'}
          <span className="small">Хэд хэдэн зураг зэрэг сонгож болно · эхний зураг нүүр зураг болно · {value.length}/{max}</span>
        </div>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = e.target.files; add(f); e.target.value = ''; }} />
      {err && <div className="alert bad" role="alert">{err}</div>}
    </div>
  );
}
