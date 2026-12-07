"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/useApi";
import { CODES, SPECIES } from "@/lib/species";
import { Empty, Loading, ErrorBox } from "@/components/ui";
import { ProductCard, LiveCard, CATEGORY_MN } from "@/components/cards";

const F0 = { category: "", species: "", herder: "", province: "", maxPrice: "", inStock: "", sort: "newest", q: "" };
const KEYS = Object.keys(F0);

export default function Market() {
  const [f, setF] = useState(F0);
  const [ready, setReady] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Start from the link's filters (e.g. /shop/market?category=meat&species=cattle from the meat chart).
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const init = { ...F0 };
    KEYS.forEach((k) => { if (u.get(k)) init[k] = u.get(k); });
    setF(init);
    setReady(true);
  }, []);
  // Keep the address in sync so a filtered list can be shared or reloaded.
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !(k === "sort" && v === "newest"))).toString();
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  }, [f, ready]);

  // Typing in the price or search box waits a moment before asking the server.
  const typed = useDebounced(JSON.stringify({ maxPrice: f.maxPrice, q: f.q }), 400);
  const query = useMemo(() => ({ ...f, ...JSON.parse(typed) }), [f, typed]);
  const herders = useApi(() => api.herders(), []);
  const { data, error, loading, reload } = useApi(async () => {
    if (!ready) return null;
    const q = Object.fromEntries(Object.entries(query).filter(([, v]) => v));
    const [p, live] = await Promise.all([api.products(q), api.animals({ forSale: "true", species: query.species || undefined })]);
    return { p: p.products, live: live.animals };
  }, [JSON.stringify(query), ready]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target.checked ? "true" : "") : e.target.value });
  const pick = (k, v) => setF({ ...f, [k]: f[k] === v ? "" : v });
  const active = KEYS.some((k) => k !== "sort" && f[k]);
  const hs = herders.data?.herders || [];
  const provinces = [...new Set(hs.map((h) => h.province))].filter(Boolean).sort();

  return (
    <section>
      <h1>Зах</h1>
      <p className="mute" style={{ marginTop: 0 }}>Малчдаас шууд: мах, сүү, ноос ноолуур.</p>
      <div className="split">
        <aside className="side" aria-label="Шүүлтүүр">
          <button className="btn ghost sm filter-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>Шүүлтүүр{active ? " •" : ""}</button>
          <div className={`sidebody${showFilters ? " open" : ""}`}>
            <div className="sidehead"><b>Шүүлтүүр</b>{active && <button className="linkish small" onClick={() => setF(F0)}>Арилгах</button>}</div>
            <label>Хайх<input type="search" value={f.q} onChange={set("q")} placeholder="ж: аарц, борц" maxLength={60} /></label>
            <fieldset className="fs"><legend>Ангилал</legend>
              <div className="chips">{Object.entries(CATEGORY_MN).map(([k, t]) => (
                <button key={k} type="button" className={`fchip${f.category === k ? " on" : ""}`} onClick={() => pick("category", k)}>{t}</button>))}</div>
            </fieldset>
            <fieldset className="fs"><legend>Мал</legend>
              <div className="chips">{CODES.map((c) => (
                <button key={c} type="button" className={`fchip${f.species === c ? " on" : ""}`} onClick={() => pick("species", c)}>{SPECIES[c].mn}</button>))}</div>
            </fieldset>
            <label>Малчин
              <select value={f.herder} onChange={set("herder")}><option value="">Бүгд</option>{hs.map((h) => <option key={h.id} value={h.slug}>{h.display_name}</option>)}</select></label>
            <label>Аймаг
              <select value={f.province} onChange={set("province")}><option value="">Бүгд</option>{provinces.map((p) => <option key={p}>{p}</option>)}</select></label>
            <label>Дээд үнэ (₮)<input type="number" min="1" step="1000" inputMode="numeric" value={f.maxPrice} onChange={set("maxPrice")} placeholder="ж: 50000" /></label>
            <label className="check"><input type="checkbox" checked={!!f.inStock} onChange={set("inStock")} />Зөвхөн нөөцтэй</label>
          </div>
        </aside>
        <div className="main">
          <div className="resultbar">
            <span className="mute">{data ? `${data.p.length} бүтээгдэхүүн` : ""}{loading && data ? " · шинэчилж байна…" : ""}</span>
            <label className="row tight" style={{ flexDirection: "row", alignItems: "center" }}>Эрэмбэ
              <select value={f.sort} onChange={set("sort")} style={{ width: "auto" }}><option value="newest">Шинэ нь эхэндээ</option><option value="price_asc">Үнэ: багаас их</option></select></label>
          </div>
          {!data && loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : data && (
            <>
              {data.p.length ? <div className="grid">{data.p.map((p) => <ProductCard key={p.id} p={p} />)}</div>
                : <Empty>Шүүлтүүрт тохирох бүтээгдэхүүн алга.</Empty>}
              <h2>Худалдаанд буй амьд мал</h2>
              <p className="mute small" style={{ marginTop: 0 }}>Эдгээр нь малчны зарж буй амьд мал (хүнсний бүтээгдэхүүн биш).</p>
              {data.live.length ? <div className="grid">{data.live.map((a) => <LiveCard key={a.id} a={a} />)}</div>
                : <Empty>Одоогоор худалдаанд амьд мал алга.</Empty>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
