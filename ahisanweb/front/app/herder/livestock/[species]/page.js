"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { SPECIES } from "@/lib/species";
import { daysUntil } from "@/lib/format";
import { saleReadiness } from "@/lib/readiness";
import { Badge, Loading, ErrorBox, Empty } from "@/components/ui";
import { HerderAnimalCard, sexMn } from "@/components/AnimalCard";
import BulkVaccinate from "@/components/BulkVaccinate";

const F0 = { stage: "", sex: "", vaccination: "", forSale: false, breeding: false, recent: false, ready: false };
const NEEDS = ["overdue", "upcoming", "no_record"];

export default function Category() {
  const { species: code } = useParams();
  const m = SPECIES[code];
  const [f, setF] = useState(F0);
  const [sel, setSel] = useState(() => new Set());
  const [msg, setMsg] = useState({ t: "", bad: false });
  const [showFilters, setShowFilters] = useState(false);
  const meta = useApi(() => api.species(), []);
  // The whole list is loaded once; filtering, counts and alerts are computed here so they react instantly.
  const list = useApi(() => api.herderAnimals({ species: code }), [code]);
  const all = list.data?.animals;

  const calc = useMemo(() => {
    const animals = all || [];
    const recent = new Set([...animals].sort((a, b) => String(b.registered_at).localeCompare(String(a.registered_at))).slice(0, 2).map((a) => a.id));
    const shown = animals.filter((a) =>
      (!f.stage || (f.stage === "young") === a.is_young) &&
      (!f.sex || a.sex === f.sex) &&
      (!f.vaccination || a.vaccination_status === f.vaccination) &&
      (!f.forSale || a.status === "for_sale") &&
      (!f.breeding || a.purpose === "Breeding") &&
      (!f.recent || recent.has(a.id)) &&
      (!f.ready || saleReadiness(a).level === "ready"));
    const count = (s) => animals.filter((a) => a.vaccination_status === s).length;
    return {
      shown,
      counts: { up_to_date: count("up_to_date"), upcoming: count("upcoming"), overdue: count("overdue"), no_record: count("no_record") },
      overdue: animals.filter((a) => a.vaccination_status === "overdue"),
      soon: animals.filter((a) => a.vaccination_status === "upcoming" && daysUntil(a.next_due_on) <= 14),
      none: animals.filter((a) => a.vaccination_status === "no_record"),
      ready: animals.filter((a) => saleReadiness(a).level === "ready"),
    };
  }, [all, f]);

  if (!m) return <Empty>Ийм төрлийн мал алга. <Link href="/herder/livestock">Буцах</Link></Empty>;
  const sp = meta.data?.species.find((s) => s.code === code);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allShownOn = calc.shown.length > 0 && calc.shown.every((a) => sel.has(a.id));
  const toggleShown = () => setSel((s) => { const n = new Set(s); calc.shown.forEach((a) => (allShownOn ? n.delete(a.id) : n.add(a.id))); return n; });
  const focus = (patch, ids) => { setF({ ...F0, ...patch }); if (ids) setSel(new Set(ids.map((a) => a.id))); };
  const done = (r, mode, vaccine) => {
    setSel(new Set());
    setMsg({ t: mode === "given" ? `${vaccine}: ${r.animals} мал вакцинжсан гэж тэмдэглэгдлээ.` : `${vaccine}: ${r.animals} малд товлогдлоо.`, bad: false });
    list.reload();
  };
  const onPhoto = (t, bad) => { setMsg({ t: bad ? `Зураг хадгалагдсангүй: ${t}` : t, bad: !!bad }); if (!bad) list.reload(); };
  const alerts = [
    calc.overdue.length > 0 && { k: "bad", t: `${calc.overdue.length} малын вакцин хоцорсон`, b: "Харах", go: () => focus({ vaccination: "overdue" }, calc.overdue) },
    calc.soon.length > 0 && { k: "warn", t: `${calc.soon.length} малын вакцин 14 хоногт ойртсон`, b: "Харах", go: () => focus({ vaccination: "upcoming" }, calc.soon) },
    calc.none.length > 0 && { k: "", t: `${calc.none.length} малд вакцины бүртгэл алга`, b: "Харах", go: () => focus({ vaccination: "no_record" }, calc.none) },
    calc.ready.length > 0 && { k: "gold", t: `${calc.ready.length} мал зарахад бэлэн харагдаж байна`, b: "Харах", go: () => focus({ ready: true }) },
  ].filter(Boolean);
  const VAXOPTS = [["", "Бүгд", all?.length], ["up_to_date", "Вакцинжсан", calc.counts.up_to_date], ["upcoming", "Удахгүй", calc.counts.upcoming], ["overdue", "Хоцорсон", calc.counts.overdue], ["no_record", "Бүртгэлгүй", calc.counts.no_record]];
  const active = Object.values(f).some(Boolean);

  return (
    <section>
      <Link href="/herder" className="small">‹ Нүүр</Link>
      <div className="row between">
        <div className="row"><Badge code={code} size={52} /><h1>{m.mn}</h1></div>
        <Link className="btn big" href={`/herder/livestock/${code}/new`}>+ {m.mn.toLowerCase()} нэмэх</Link>
      </div>
      {msg.t && <div className={`alert ${msg.bad ? "bad" : "ok"}`} role="status" style={{ marginTop: 10 }}>{msg.t}</div>}
      {alerts.length > 0 && (
        <div className="alerts" aria-label="Сануулга">
          {alerts.map((x) => (
            <div key={x.t} className={`alertrow ${x.k}`}><span>{x.t}</span><button className="btn ghost sm" onClick={x.go}>{x.b}</button></div>
          ))}
        </div>
      )}
      <div className="split">
        <aside className="side" aria-label="Шүүлтүүр">
          <button className="btn ghost sm filter-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>Шүүлтүүр{active ? " •" : ""}</button>
          <div className={`sidebody${showFilters ? " open" : ""}`}>
            <div className="sidehead"><b>Шүүлтүүр</b>{active && <button className="linkish small" onClick={() => setF(F0)}>Арилгах</button>}</div>
            <fieldset className="fs"><legend>Вакцин</legend>
              {VAXOPTS.map(([k, t, n]) => (
                <label key={k} className="check"><input type="radio" name="vax" checked={f.vaccination === k} onChange={() => setF({ ...f, vaccination: k })} />{t}<span className="mute small">{n ?? 0}</span></label>
              ))}
            </fieldset>
            <fieldset className="fs"><legend>Зөвхөн</legend>
              <label className="check"><input type="checkbox" checked={f.ready} onChange={set("ready")} />Зарахад бэлэн</label>
              <label className="check"><input type="checkbox" checked={f.forSale} onChange={set("forSale")} />Зарж буй</label>
              <label className="check"><input type="checkbox" checked={f.breeding} onChange={set("breeding")} />Үржлийн</label>
              <label className="check"><input type="checkbox" checked={f.recent} onChange={set("recent")} />Сүүлд нэмсэн</label>
            </fieldset>
            <fieldset className="fs"><legend>Нас</legend>
              <div className="chips">
                {[["", "Бүгд"], ["young", "Төл"], ["adult", "Том мал"]].map(([k, t]) => (
                  <button key={k} type="button" className={`fchip${f.stage === k ? " on" : ""}`} onClick={() => setF({ ...f, stage: k })}>{t}</button>))}
              </div>
            </fieldset>
            {sp?.sexes?.length > 1 && (
              <fieldset className="fs"><legend>Хүйс</legend>
                <div className="chips">
                  {["", ...sp.sexes].map((x) => (
                    <button key={x} type="button" className={`fchip${f.sex === x ? " on" : ""}`} onClick={() => setF({ ...f, sex: x })}>{x ? sexMn(x) : "Бүгд"}</button>))}
                </div>
              </fieldset>
            )}
          </div>
        </aside>
        <div className="main">
          {list.loading && !all ? <Loading /> : list.error ? <ErrorBox error={list.error} onRetry={list.reload} /> : all.length === 0 ? (
            <Empty>{m.mn} одоогоор бүртгээгүй байна. <Link href={`/herder/livestock/${code}/new`}>Нэмэх</Link></Empty>
          ) : (
            <>
              <div className="toolbar">
                <label className="check"><input type="checkbox" checked={allShownOn} onChange={toggleShown} disabled={!calc.shown.length} />Бүгдийг сонгох</label>
                <button className="btn ghost sm" onClick={() => setSel(new Set(calc.shown.filter((a) => NEEDS.includes(a.vaccination_status)).map((a) => a.id)))}>Вакцин хэрэгтэйг сонгох</button>
                <span className="mute small">{calc.shown.length} / {all.length}</span>
              </div>
              {calc.shown.length === 0 ? <Empty>Шүүлтүүрт тохирох мал алга.</Empty> : (
                <div className="grid cards">
                  {calc.shown.map((a) => <HerderAnimalCard key={a.id} a={a} youngName="Төл" selected={sel.has(a.id)} onToggle={() => toggle(a.id)} onPhoto={onPhoto} />)}
                </div>
              )}
              {sel.size > 0 && <BulkVaccinate ids={[...sel]} onClear={() => setSel(new Set())} onDone={done} />}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
