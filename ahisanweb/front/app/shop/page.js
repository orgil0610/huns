"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { SPECIES, CODES } from "@/lib/species";
import { Badge, Loading, ErrorBox } from "@/components/ui";
import { HerderCard, ProductCard } from "@/components/cards";
import CutsDiagram from "@/components/CutsDiagram";

// Simple line-art steppe for the hero (no photo needed).
const Steppe = () => (
  <svg viewBox="0 0 420 260" role="img" aria-label="Тал нутаг, гэр, мал" style={{ width: "100%", height: "auto" }}>
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F6C98A" stopOpacity=".35" /><stop offset="1" stopColor="#F6C98A" stopOpacity="0" /></linearGradient></defs>
    <rect width="420" height="260" rx="22" fill="url(#sky)" />
    <circle cx="320" cy="70" r="30" fill="#F6C98A" opacity=".9" />
    <path d="M0,170 C70,130 140,150 210,135 C280,120 340,140 420,120 L420,260 L0,260 Z" fill="#F3D9C9" opacity=".25" />
    <path d="M0,200 C90,170 170,190 250,175 C320,162 370,178 420,170 L420,260 L0,260 Z" fill="#F3D9C9" opacity=".35" />
    <g fill="none" stroke="#FBEFE4" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M86,196 L86,168 C86,150 108,140 124,140 C140,140 162,150 162,168 L162,196 Z" />
      <path d="M86,168 C100,160 148,160 162,168 M118,196 L118,176 L130,176 L130,196 M124,140 L124,132" />
      <path d="M250,200 c4,-10 16,-14 30,-12 c10,-8 26,-6 30,4 c6,0 8,6 4,10 M262,200 l0,12 M298,200 l0,12" />
      <path d="M330,206 c2,-8 10,-12 20,-10 c8,-6 20,-4 22,4 c4,0 6,4 2,8 M338,206 l0,10 M364,206 l0,10" />
      <path d="M200,212 c6,-12 20,-16 36,-12 l8,-14 l6,4 l-6,14 c4,4 4,10 0,12 M210,212 l-2,16 M232,212 l2,16" />
    </g>
  </svg>
);

const PERKS = [
  ["✓", "Малчнаас шууд", "Дундын ченжгүй — үнэ нь шударга, малчинд илүү ашигтай."],
  ["♥", "Мал бүрийн түүх", "Жин, вакцин, зураг бүхий нээлттэй бүртгэлтэй мал."],
  ["★", "Шинэхэн, байгалийн", "Бэлчээрийн малын мах, сүү, ноос ноолуур."],
];

export default function Home() {
  const [cutCode, setCutCode] = useState("cattle");
  const { data, error, loading, reload } = useApi(async () => {
    const [h, p] = await Promise.all([api.herders(), api.products({ inStock: "true" })]);
    return { h: h.herders, p: p.products };
  }, []);
  return (
    <section>
      <div className="hero">
        <div>
          <div className="eyebrow">Орон нутгийн · Эх сурвалж нь тодорхой · Шууд</div>
          <h1>Малчнаа таньж, махаа сонго.</h1>
          <p>Аарц, сүү, мах, ноос ноолуурыг бэлчээрийн мал маллагч гэр бүлүүдээс шууд захиална.</p>
          <div className="row">
            <Link className="btn gold big" href="/shop/market">Захиалга өгөх</Link>
            <Link className="btn big" style={{ background: "rgba(255,255,255,.12)" }} href="/shop/livestock">Мал үзэх</Link>
          </div>
          {data && (
            <div className="stats">
              <div><b>{data.h.length}</b><span>малчин</span></div>
              <div><b>{data.p.length}</b><span>бүтээгдэхүүн</span></div>
              <div><b>5</b><span>хошуу мал</span></div>
            </div>
          )}
        </div>
        <Steppe />
      </div>

      <div className="perks">{PERKS.map(([i, b, t]) => <div className="perk" key={b}><i aria-hidden="true">{i}</i><div><b>{b}</b><span>{t}</span></div></div>)}</div>

      <div className="sechead"><h2>Таван хошуу мал</h2><Link href="/shop/livestock">Бүгд →</Link></div>
      <div className="speciesrow" style={{ marginTop: 12 }}>
        {CODES.map((c) => (
          <Link key={c} href={`/shop/livestock/${c}`} className="spchip">
            <Badge code={c} size={42} />
            <b>{SPECIES[c].mn}</b>
          </Link>
        ))}
      </div>

      <div className="sechead"><h2>Махны хөтөч</h2><span className="mute small">Хэсэг бүр дээр очоод тайлбарыг үзээрэй</span></div>
      <div className="sptabs" role="tablist" aria-label="Мал сонгох">
        {CODES.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cutCode === c} className={`sptab${cutCode === c ? " on" : ""}`} onClick={() => setCutCode(c)}>{SPECIES[c].mn}</button>
        ))}
      </div>
      <CutsDiagram code={cutCode} products={data?.p || []} />

      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && (
        <>
          <div className="sechead"><h2>Шинэ бүтээгдэхүүн</h2><Link href="/shop/market">Зах руу →</Link></div>
          <div className="grid" style={{ marginTop: 12 }}>{data.p.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>
          <div className="sechead"><h2>Манай малчид</h2></div>
          <div className="grid" style={{ marginTop: 12 }}>{data.h.slice(0, 4).map((h) => <HerderCard key={h.id} h={h} />)}</div>
        </>
      )}
    </section>
  );
}
