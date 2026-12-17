'use client';
import { useRef, useState } from 'react';
import { api } from '@/lib/api';
import { date } from '@/lib/format';
import { fileToDataUrl, today } from '@/lib/image';
import { Photo } from '@/components/ui';
import Icon from '@/components/Icon';

// Photo log for one animal, recorded like weigh-ins: a date, a picture and an optional note.
// The newest photo (by date) is the one shown on the animal's card.
export default function PhotoRecord({ animal, onSaved }) {
  const input = useRef(null);
  const [preview, setPreview] = useState('');
  const [takenOn, setTakenOn] = useState(today());
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState('');
  const photos = [...(animal.photos || [])].reverse(); // newest first

  const load = async (file) => {
    setErr('');
    try { setPreview(await fileToDataUrl(file)); } catch (x) { setErr(x.message); }
  };
  const save = async (e) => {
    e.preventDefault();
    if (!preview) { setErr('Эхлээд зураг сонгоно уу.'); return; }
    setBusy(true); setErr('');
    try {
      await api.addPhoto(animal.id, { dataUrl: preview, takenOn, caption: caption || undefined });
      setPreview(''); setCaption(''); setTakenOn(today());
      onSaved?.('Зураг хадгалагдлаа. Карт дээр хамгийн сүүлийн зураг харагдана.');
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const remove = async (p) => {
    if (!window.confirm(`${date(p.taken_on)}-ны зургийг устгах уу?`)) return;
    try { await api.deletePhoto(animal.id, p.id); onSaved?.('Зураг устгагдлаа.'); } catch (x) { setErr(x.message); }
  };

  return (
    <div className="card">
      <h3>Зургийн бүртгэл</h3>
      <p className="mute small" style={{ margin: 0 }}>Жингээ бүртгэдэг шиг үе үе зураг авч нэмээрэй. Хамгийн сүүлийн зураг малын карт дээр гарна.</p>
      <form className="photoform" onSubmit={save}>
        <div className={`drop full${over ? ' over' : ''}`} role="button" tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) load(f); }}>
          {preview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview} alt="Сонгосон зураг" />
            : <><Icon name="photo_camera" size={32} />Зураг авах эсвэл сонгох<span className="small">(утаснаас шууд камер нээгдэнэ)</span></>}
        </div>
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) load(f); }} />
        <label>Огноо<input type="date" value={takenOn} max={today()} onChange={(e) => setTakenOn(e.target.value)} required /></label>
        <label>Тайлбар (заавал биш)<input value={caption} maxLength={200} onChange={(e) => setCaption(e.target.value)} placeholder="ж: Намрын тарга" /></label>
        {err && <div className="alert bad full" role="alert">{err}</div>}
        <div className="full row">
          <button className="btn" disabled={busy || !preview}>{busy ? 'Хадгалж байна…' : 'Зураг хадгалах'}</button>
          {preview && <button type="button" className="btn ghost" onClick={() => setPreview('')}>Болих</button>}
        </div>
      </form>
      {photos.length > 0 && (
        <div className="gallery" aria-label="Өмнөх зургууд">
          {photos.map((p, i) => (
            <div key={p.id} className={`gitem${i === 0 ? ' latest' : ''}`}>
              <Photo label={p.caption || date(p.taken_on)} ratio="1/1" src={p.url} />
              {i === 0 && <em>Карт дээр</em>}
              <span>{date(p.taken_on)}{p.caption ? ` · ${p.caption}` : ''}</span>
              <button type="button" onClick={() => remove(p)} aria-label={`${date(p.taken_on)}-ны зургийг устгах`}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
