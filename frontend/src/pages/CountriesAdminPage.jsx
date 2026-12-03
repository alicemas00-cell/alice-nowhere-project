import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Backpack, BookOpen, Plus, Save } from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { italianName, loadWorld, mapIdOf, useCountries } from "@/lib/countries";
import { PhotoPicker } from "@/components/PhotoPicker";
import { Switch } from "@/components/ui/switch";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const fieldCls = "rounded-xl border border-brand-blue-deep/15 bg-white px-3 py-2.5 outline-none focus:ring-2 focus:ring-brand-pink/40";

const AddCountry = ({ taken, onAdded }) => {
  const [options, setOptions] = useState([]);
  const [mapId, setMapId] = useState("");
  const [letter, setLetter] = useState("A");
  useEffect(() => {
    let alive = true;
    loadWorld().then((fs) => {
      if (!alive) return;
      const opts = fs.map((f) => ({ id: mapIdOf(f), name: italianName(f) })).filter((o) => o.id && o.name);
      setOptions(opts.sort((a, b) => a.name.localeCompare(b.name, "it")));
    });
    return () => { alive = false; };
  }, []);
  const free = options.filter((o) => !taken.has(o.id));
  const pick = (id) => {
    setMapId(id);
    const o = options.find((x) => x.id === id);
    if (o) setLetter(o.name.normalize("NFD").charAt(0).toUpperCase());
  };
  const add = async () => {
    const o = options.find((x) => x.id === mapId);
    if (!o) return toast.error("Scegli un paese");
    try {
      await api.post("/countries", { map_id: o.id, name: o.name, letter });
      toast.success(`${o.name} aggiunto: ora è rosa sulla mappa`);
      setMapId("");
      onAdded();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-brand-blue-deep p-4 text-brand-blue-deep sm:flex-row sm:items-center" data-testid="add-country-form">
      <select value={mapId} onChange={(e) => pick(e.target.value)} className={`${fieldCls} flex-1`} data-testid="add-country-select">
        <option value="">Scegli un paese…</option>
        {free.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <select value={letter} onChange={(e) => setLetter(e.target.value)} className={fieldCls} aria-label="Lettera" data-testid="add-country-letter">
        {LETTERS.map((l) => <option key={l} value={l}>Lettera {l}</option>)}
      </select>
      <button type="button" onClick={add} className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-pink px-5 py-2.5 font-semibold text-white hover:bg-brand-pink-dark" data-testid="add-country-button">
        <Plus className="size-4" /> Aggiungi
      </button>
    </div>
  );
};

const CountryRow = ({ c, onSaved }) => {
  const [f, setF] = useState(c);
  useEffect(() => { setF(c); }, [c]);
  const save = async (patch = {}) => {
    const next = { ...f, ...patch };
    setF(next);
    try {
      await api.put(`/countries/${c.id}`, { map_id: next.map_id, name: next.name, letter: next.letter, cover_url: next.cover_url, tagline: next.tagline, hidden: next.hidden });
      toast.success("Salvato");
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };
  return (
    <li className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 sm:flex-row ${f.hidden ? "border-dashed border-brand-blue-deep/20 opacity-70" : "border-brand-blue-deep/10"}`} data-testid={`country-row-${c.slug}`}>
      <PhotoPicker url={f.cover_url} onChange={(cover_url) => save({ cover_url })} testId={`country-cover-${c.slug}`} className="h-36 w-28" label="Copertina" />
      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-2 text-3xl">{f.name}</h3>
          <select value={f.letter} onChange={(e) => setF({ ...f, letter: e.target.value })} className={`${fieldCls} py-1.5 text-sm`} aria-label="Lettera" data-testid={`country-letter-${c.slug}`}>
            {LETTERS.map((l) => <option key={l} value={l}>Lettera {l}</option>)}
          </select>
        </div>
        <input value={f.tagline} maxLength={200} onChange={(e) => setF({ ...f, tagline: e.target.value })} placeholder="Breve frase (es. La prima tappa del viaggio)" className={`${fieldCls} w-full`} data-testid={`country-tagline-${c.slug}`} />
        <div className="flex flex-wrap items-center gap-3 pt-1 text-sm font-semibold">
          <label className="flex items-center gap-2"><Switch checked={!f.hidden} onCheckedChange={(v) => save({ hidden: !v })} data-testid={`country-visible-${c.slug}`} /> {f.hidden ? "Nascosto" : "Visibile"}</label>
          <button type="button" onClick={() => save()} className="inline-flex items-center gap-1 rounded-full bg-brand-pink px-4 py-1.5 text-white" data-testid={`country-save-${c.slug}`}><Save className="size-4" /> Salva</button>
          <Link to={`/${c.slug}`} className="inline-flex items-center gap-1 text-brand-blue hover:underline" data-testid={`country-stories-${c.slug}`}><BookOpen className="size-4" /> Racconti</Link>
          <Link to={`/scrivi/pagina/zaino-${c.slug}`} className="inline-flex items-center gap-1 text-brand-blue hover:underline" data-testid={`country-pack-${c.slug}`}><Backpack className="size-4" /> Zaino</Link>
        </div>
      </div>
    </li>
  );
};

const NoticeSetting = () => {
  const [text, setText] = useState("");
  useEffect(() => { api.get("/settings").then((r) => setText(r.data?.affiliate_notice || "")).catch(() => {}); }, []);
  const save = async () => {
    try {
      await api.put("/settings", { affiliate_notice: text });
      toast.success("Avviso aggiornato");
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };
  return (
    <div className="mt-14" data-testid="notice-setting">
      <h2 className="text-3xl">Avviso sui link affiliati</h2>
      <p className="mt-1 text-sm text-brand-blue-deep/70">Compare da solo su ogni articolo o zaino che contiene link affiliati, e in fondo al PDF.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} className={`${fieldCls} mt-3 w-full resize-none`} data-testid="notice-textarea" />
      <button type="button" onClick={save} className="mt-2 inline-flex items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 font-semibold text-white" data-testid="notice-save"><Save className="size-4" /> Salva avviso</button>
    </div>
  );
};

export default function CountriesAdminPage() {
  const { user } = useAuth();
  const [countries, reload] = useCountries(user);
  const taken = useMemo(() => new Set((countries || []).map((c) => c.map_id)), [countries]);
  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="countries-admin">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Area autrice</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Paesi visitati</h1>
      <p className="mt-3 text-brand-blue-deep/70">Ogni paese che aggiungi diventa rosa sulla mappa e riceve la sua pagina di racconti e il suo zaino.</p>
      <div className="mt-8"><AddCountry taken={taken} onAdded={reload} /></div>
      {countries === null && <p className="mt-8">Caricamento…</p>}
      <ul className="mt-8 space-y-4">
        {(countries || []).map((c) => <CountryRow key={c.id} c={c} onSaved={reload} />)}
      </ul>
      <NoticeSetting />
    </section>
  );
}
