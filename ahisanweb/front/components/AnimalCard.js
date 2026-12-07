'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ageText, date, dueText } from '@/lib/format';
import { Photo, VaxIcon, vaxLabel } from '@/components/ui';
import { saleReadiness } from '@/lib/readiness';
import { SPECIES } from '@/lib/species';
import { api } from '@/lib/api';
import { fileToDataUrl, today } from '@/lib/image';

const SEX_MN = { Mare: 'Гүү', Stallion: 'Азарга', Gelding: 'Агт', Cow: 'Үнээ', Bull: 'Бух', Ox: 'Шар', Female: 'Ингэ', Male: 'Буур',
  Ewe: 'Эм хонь', Ram: 'Хуц', Wether: 'Ирэг', Doe: 'Эм ямаа', Buck: 'Ухна' };
export const sexMn = (s) => SEX_MN[s] || s;
const PURPOSE_MN = { Breeding: 'Үржил', Dairy: 'Сүү', Milk: 'Сүү', Beef: 'Мах', Meat: 'Мах', Wool: 'Ноос', Cashmere: 'Ноолуур', Riding: 'Унаа', Work: 'Ажил' };
export const purposeMn = (p) => PURPOSE_MN[p] || p;

// Camera button on a card: pick or take a photo and it becomes the card picture at once (dated today).
function QuickPhoto({ a, onDone }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await api.addPhoto(a.id, { dataUrl: await fileToDataUrl(file), takenOn: today() });
      onDone?.(`${a.tag}: зураг шинэчлэгдлээ.`);
    } catch (x) { onDone?.(x.message, true); }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="camfab" onClick={() => input.current?.click()} disabled={busy}
        aria-label={`${a.tag}-ийн зураг нэмэх`} title="Зураг нэмэх">
        {busy ? <span className="spin" aria-hidden="true" /> : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" />
          </svg>)}
      </button>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
    </>
  );
}

// Herder's own card: a big photo first, then the few facts a herder checks every day.
export function HerderAnimalCard({ a, youngName, selected, onToggle, onPhoto }) {
  const r = saleReadiness(a);
  const pending = a.vaccination_status === 'overdue' || a.vaccination_status === 'upcoming';
  return (
    <div className={`hcard${selected ? ' sel' : ''}`}>
      <div className="hmedia">
        <Link href={`/herder/animals/${a.id}`} tabIndex={-1} aria-hidden="true">
          <Photo label={a.tag} ratio="4/3" src={a.photo_url} code={a.species_code} />
        </Link>
        <label className="hpick" title="Олноор нь вакцинжуулахаар сонгох">
          <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`${a.tag} сонгох`} />
        </label>
        <QuickPhoto a={a} onDone={onPhoto} />
        {a.photo_taken_on && <span className="phdate">{date(a.photo_taken_on)}</span>}
      </div>
      <Link href={`/herder/animals/${a.id}`} className="hbody">
        <div className="htop"><b>{a.tag}</b><VaxIcon a={a} size={22} /></div>
        <div className="hfacts">
          <span>{a.is_young && youngName ? youngName : sexMn(a.sex)}</span>
          <span>{ageText(a.age_months)}</span>
          {a.latest_weight_kg != null && <span><b>{Number(a.latest_weight_kg)}</b> кг</span>}
        </div>
        {pending && a.next_due_on && <div className={`due ${a.vaccination_status === 'overdue' ? 'bad' : 'warn'}`}>Вакцин: {dueText(a.next_due_on)}</div>}
        <div className="htags">
          {a.status === 'for_sale' && <span className="tag gold">Зарж байна</span>}
          {a.status === 'sold' && <span className="tag">Зарагдсан</span>}
          {r.level === 'ready' && <span className="tag ok">Зарахад бэлэн</span>}
          <span className="tag">{purposeMn(a.purpose)}</span>
        </div>
      </Link>
    </div>
  );
}

// Customer card: photo-led and inviting, with the trust signals (vaccination, weight, herder) up front.
export function ShopAnimalCard({ a }) {
  const sale = a.status === 'for_sale';
  const vaxOk = a.vaccination_status === 'up_to_date';
  return (
    <Link href={`/shop/animals/${a.id}`} className="scard">
      <div className="smedia">
        <Photo label={`${a.tag} ${a.breed}`} ratio="4/3" src={a.photo_url} code={a.species_code} />
        {sale && <span className="ribbon">Худалдаанд</span>}
        {vaxOk && <span className={`trust${a.vet_verified ? ' ver' : ''}`}><VaxIcon a={a} size={16} />{a.vet_verified ? 'Малын эмч баталсан' : 'Вакцинжсан'}</span>}
      </div>
      <div className="sbody">
        <div className="stitle">
          <h3>{a.breed} {SPECIES[a.species_code]?.mn.toLowerCase()}</h3>
          <span className="code">{a.tag}</span>
        </div>
        <div className="sstats">
          <div><small>Нас</small><b>{ageText(a.age_months) || '—'}</b></div>
          <div><small>Жин</small><b>{a.latest_weight_kg != null ? `${Number(a.latest_weight_kg)} кг` : '—'}</b></div>
          <div><small>Хүйс</small><b>{sexMn(a.sex)}</b></div>
        </div>
        {!vaxOk && <div className="mute small">{vaxLabel(a)}</div>}
        <div className="sfoot">
          <span className="who">{a.herder_name}{a.herder_province ? ` · ${a.herder_province}` : ''}</span>
          <span className="go">Үзэх →</span>
        </div>
      </div>
    </Link>
  );
}
