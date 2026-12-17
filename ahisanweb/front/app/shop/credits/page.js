import { PHOTO_CREDITS } from '@/lib/photoCredits';

export const metadata = { title: 'Зургийн эх сурвалж · Малчин Маркет' };

export default function Credits() {
  return (
    <section className="wrap page">
      <h1>Зургийн эх сурвалж</h1>
      <p className="lead">Туршилтын өгөгдөлд ашигласан чөлөөт лицензтэй зургууд. Хэмжээг нь багасгаж, тайрсан.</p>
      <ul className="credits">{PHOTO_CREDITS.map((c) => (
        <li key={c.page}><a href={c.page}>{c.title}</a><span>{c.author}</span>{c.licenseUrl ? <a href={c.licenseUrl}>{c.license}</a> : <span>{c.license}</span>}</li>))}</ul>
    </section>
  );
}
