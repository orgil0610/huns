"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { SPECIES } from "@/lib/species";
import { Loading, ErrorBox } from "@/components/ui";
import { fileToDataUrl, today } from "@/lib/image";
import { sexMn, purposeMn } from "@/components/AnimalCard";

export default function NewAnimal() {
  const { species: code } = useParams();
  const router = useRouter();
  const m = SPECIES[code];
  const { data, error, loading } = useApi(() => api.species(), []);
  const [f, setF] = useState({
    tag: "",
    breed: "",
    sex: "",
    purpose: "",
    ageValue: "",
    ageUnit: "y",
    weightKg: "",
    productionNote: "",
    careNotes: "",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState("");
  if (!m) return <ErrorBox error="Ийм төрлийн мал алга." />;
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const sp = data.species.find((s) => s.code === code);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { id } = await api.addAnimal({
        tag: f.tag,
        speciesCode: code,
        breed: f.breed,
        sex: f.sex || sp.sexes[0],
        purpose: f.purpose || sp.purposes[0],
        age: { value: f.ageValue, unit: f.ageUnit },
        weightKg: f.weightKg,
        careNotes: f.careNotes,
        productionNote: f.productionNote,
      });
      // The first photo is optional; if it fails the animal is still saved and the photo can be added later.
      if (photo) await api.addPhoto(id, { dataUrl: photo, takenOn: today() }).catch(() => {});
      router.push(`/herder/livestock/${code}`);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }
  return (
    <section>
      <Link href={`/herder/livestock/${code}`} className="small">
        ‹ {m.mn}
      </Link>
      <h1>{m.mn.toLowerCase()} нэмэх</h1>
      <form className="card form" onSubmit={save}>
        <label>
          Код
          <input
            value={f.tag}
            onChange={set("tag")}
            placeholder={`ж: ${m.en[0]}-305`}
            required
          />
        </label>
        <label>
          Үйлдвэр
          <input value={f.breed} onChange={set("breed")} required />
        </label>
        <label>
          Хүйс
          <select value={f.sex || sp.sexes[0]} onChange={set("sex")}>
            {sp.sexes.map((x) => (
              <option key={x} value={x}>{sexMn(x)}</option>
            ))}
          </select>
        </label>
        <label>
          Зориулалт
          <select value={f.purpose || sp.purposes[0]} onChange={set("purpose")}>
            {sp.purposes.map((x) => (
              <option key={x} value={x}>{purposeMn(x)}</option>
            ))}
          </select>
        </label>
        <label>
          Нас
          <input
            type="number"
            min="0"
            max="40"
            value={f.ageValue}
            onChange={set("ageValue")}
            required
          />
        </label>
        <label>
          Насны төрөл
          <select value={f.ageUnit} onChange={set("ageUnit")}>
            <option value="y">Жил</option>
            <option value="m">Сар (төл)</option>
          </select>
        </label>
        <label>
          Жин (kg)
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={f.weightKg}
            onChange={set("weightKg")}
            required
          />
        </label>
        <label>
          {m.note}
          <input value={f.productionNote} onChange={set("productionNote")} />
        </label>
        <label className="full">
          Зураг (заавал биш)
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return setPhoto("");
              try { setPhoto(await fileToDataUrl(file)); } catch (x) { setErr(x.message); }
            }}
          />
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Сонгосон зураг" style={{ maxHeight: 180, width: "auto", borderRadius: 12, marginTop: 6 }} />
          )}
        </label>
        <label className="full">
          Нэмэлт мэдээлэл
          <input value={f.careNotes} onChange={set("careNotes")} />
        </label>
        {err && (
          <div className="alert bad full" role="alert">
            {err}
          </div>
        )}
        <div className="row full">
          <button className="btn" disabled={busy}>
            {busy ? "Хадгалж байна…" : "Хадгалах"}
          </button>
          <Link className="btn ghost" href={`/herder/livestock/${code}`}>
            Цуцлах
          </Link>
        </div>
      </form>
    </section>
  );
}
