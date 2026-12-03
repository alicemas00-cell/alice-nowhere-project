import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Plus, Save, Trash2 } from "lucide-react";
import { api, formatApiError } from "@/lib/api";
import { RichEditor } from "@/components/editor/RichEditor";
import { PhotoPicker } from "@/components/PhotoPicker";

const rid = () => Math.random().toString(36).slice(2, 12);
const fieldCls = "w-full rounded-xl border border-brand-blue-deep/15 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-brand-pink/40";
const iconBtn = "rounded-lg p-2 hover:bg-brand-pink-soft disabled:opacity-30";
const swap = (arr, i, d) => { const n = [...arr]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; };

const ItemRow = ({ item, si, i, last, sections, onChange, onMove, onRemove, onSection }) => (
  <li className="flex flex-col gap-3 rounded-2xl border border-brand-blue-deep/10 bg-white p-4 sm:flex-row" data-testid={`edit-item-${si}-${i}`}>
    <PhotoPicker url={item.photo_url} onChange={(photo_url) => onChange({ ...item, photo_url })} testId={`edit-item-photo-${si}-${i}`} />
    <div className="flex-1 space-y-2">
      <input value={item.name} maxLength={120} onChange={(e) => onChange({ ...item, name: e.target.value })} placeholder="Nome dell'oggetto" className={fieldCls} data-testid={`edit-item-name-${si}-${i}`} />
      <textarea value={item.note} maxLength={600} rows={2} onChange={(e) => onChange({ ...item, note: e.target.value })} placeholder="La tua nota personale…" className={`${fieldCls} resize-none`} style={{ fontFamily: "Caveat, cursive", fontSize: 20 }} data-testid={`edit-item-note-${si}-${i}`} />
      <input value={item.affiliate_url || ""} maxLength={1000} onChange={(e) => onChange({ ...item, affiliate_url: e.target.value })} placeholder="Link affiliato (facoltativo) https://…" className={fieldCls} data-testid={`edit-item-affiliate-${si}-${i}`} />
      <select value={si} onChange={(e) => onSection(Number(e.target.value))} className={`${fieldCls} text-sm`} aria-label="Sposta in un'altra sezione" data-testid={`edit-item-section-${si}-${i}`}>
        {sections.map((s, j) => <option key={s.id} value={j}>Sezione: {s.title || "senza titolo"}</option>)}
      </select>
    </div>
    <div className="flex gap-1 sm:flex-col">
      <button type="button" aria-label="Sposta su" disabled={i === 0} onClick={() => onMove(-1)} className={iconBtn} data-testid={`edit-item-up-${si}-${i}`}><ArrowUp className="size-4" /></button>
      <button type="button" aria-label="Sposta giù" disabled={last} onClick={() => onMove(1)} className={iconBtn} data-testid={`edit-item-down-${si}-${i}`}><ArrowDown className="size-4" /></button>
      <button type="button" aria-label="Togli oggetto" onClick={onRemove} className="rounded-lg p-2 text-red-600 hover:bg-red-50" data-testid={`edit-item-remove-${si}-${i}`}><Trash2 className="size-4" /></button>
    </div>
  </li>
);

const SectionsEditor = ({ sections, setSections }) => {
  const setSec = (si, fn) => setSections((ss) => ss.map((s, j) => (j === si ? fn(s) : s)));
  const moveItemTo = (si, id, target) => setSections((ss) => {
    const item = ss[si]?.items.find((x) => x.id === id);
    if (!item || !ss[target] || ss[target].items.some((x) => x.id === id)) return ss;
    return ss.map((s, j) => (j === si ? { ...s, items: s.items.filter((x) => x.id !== id) } : j === target ? { ...s, items: [...s.items, item] } : s));
  });
  return (
    <div className="mt-12 space-y-10" data-testid="sections-editor">
      {sections.map((s, si) => (
        <div key={s.id} className="rounded-3xl bg-brand-pink-soft/30 p-4 sm:p-6" data-testid={`edit-section-${si}`}>
          <div className="flex items-center gap-2">
            <input value={s.title} maxLength={80} onChange={(e) => setSec(si, (x) => ({ ...x, title: e.target.value }))} placeholder="Titolo della sezione" className="min-w-0 flex-1 bg-transparent font-display text-3xl outline-none" data-testid={`edit-section-title-${si}`} />
            <span className="text-sm text-brand-blue-deep/60">{s.items.length}</span>
            <button type="button" aria-label="Sezione su" disabled={si === 0} onClick={() => setSections((ss) => swap(ss, si, -1))} className={iconBtn} data-testid={`edit-section-up-${si}`}><ArrowUp className="size-4" /></button>
            <button type="button" aria-label="Sezione giù" disabled={si === sections.length - 1} onClick={() => setSections((ss) => swap(ss, si, 1))} className={iconBtn} data-testid={`edit-section-down-${si}`}><ArrowDown className="size-4" /></button>
            <button type="button" aria-label="Togli sezione" onClick={() => { if (!s.items.length || window.confirm("Togliere la sezione con tutti i suoi oggetti?")) setSections((ss) => ss.filter((_, j) => j !== si)); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50" data-testid={`edit-section-remove-${si}`}><Trash2 className="size-4" /></button>
          </div>
          <ul className="mt-4 space-y-3">
            {s.items.map((it, i) => (
              <ItemRow key={it.id} item={it} si={si} i={i} last={i === s.items.length - 1} sections={sections}
                onChange={(v) => setSec(si, (x) => ({ ...x, items: x.items.map((y, k) => (k === i ? v : y)) }))}
                onMove={(d) => setSec(si, (x) => ({ ...x, items: swap(x.items, i, d) }))}
                onRemove={() => setSec(si, (x) => ({ ...x, items: x.items.filter((_, k) => k !== i) }))}
                onSection={(t) => t !== si && moveItemTo(si, it.id, t)} />
            ))}
          </ul>
          <button type="button" onClick={() => setSec(si, (x) => ({ ...x, items: [...x.items, { id: rid(), name: "", note: "", photo_url: "", affiliate_url: "" }] }))}
            className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-dashed border-brand-pink px-4 py-2 text-sm font-semibold text-brand-pink hover:bg-white" data-testid={`edit-section-add-item-${si}`}>
            <Plus className="size-4" /> Aggiungi oggetto
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setSections((ss) => [...ss, { id: rid(), title: "", items: [] }])} className="inline-flex items-center gap-2 rounded-full bg-brand-blue-deep px-5 py-3 font-semibold text-white" data-testid="add-section-button">
        <Plus className="size-4" /> Aggiungi sezione
      </button>
    </div>
  );
};

export default function PackEditorPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isPack = slug.startsWith("zaino-");
  const viewUrl = isPack ? `/${slug.slice(6)}/zaino` : `/${slug}`;
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get(`/pages/${slug}`)
      .then((r) => { if (alive) setForm({ title: r.data?.title || "", intro_html: r.data?.intro_html || "", sections: Array.isArray(r.data?.sections) ? r.data.sections : [] }); })
      .catch(() => { toast.error("Pagina non trovata"); navigate("/"); });
    return () => { alive = false; };
  }, [slug, navigate]);

  const save = async () => {
    setSaving(true);
    try {
      const sections = form.sections.map((s) => ({ ...s, items: s.items.filter((it) => it.name.trim() || it.photo_url) }));
      const { data } = await api.put(`/pages/${slug}`, { ...form, sections });
      setForm({ title: data.title, intro_html: data.intro_html, sections: data.sections });
      toast.success("Salvato");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="page-editor">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={viewUrl} className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-pink" data-testid="page-editor-back"><ArrowLeft className="size-4" /> Torna alla pagina</Link>
        <div className="flex gap-3">
          <Link to={viewUrl} className="inline-flex items-center gap-2 rounded-full border border-brand-blue-deep/20 px-4 py-2 text-sm font-semibold" data-testid="page-editor-view"><Eye className="size-4" /> Vedi</Link>
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-white hover:bg-brand-pink-dark disabled:opacity-60" data-testid="page-editor-save">
            <Save className="size-4" /> {saving ? "Salvataggio…" : "Salva"}
          </button>
        </div>
      </div>
      <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Titolo della pagina" data-testid="page-editor-title"
        className="mt-8 w-full bg-transparent font-display text-4xl outline-none placeholder:text-brand-blue-deep/30 sm:text-5xl" />
      <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-brand-blue">Introduzione</p>
      <div className="mt-3"><RichEditor initialHtml={form.intro_html} onChange={(intro_html) => setForm((f) => ({ ...f, intro_html }))} /></div>
      {isPack && <SectionsEditor sections={form.sections} setSections={(fn) => setForm((f) => ({ ...f, sections: fn(f.sections) }))} />}
    </section>
  );
}
