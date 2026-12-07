import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Eye, ImagePlus, Save, Trash2 } from "lucide-react";
import { api, formatApiError, uploadFile } from "@/lib/api";
import { RichEditor } from "@/components/editor/RichEditor";
import { Switch } from "@/components/ui/switch";

const EMPTY = { title: "", excerpt: "", cover_url: "", content_html: "", published: false, country: "albania" };

const CoverPicker = ({ url, onChange }) => {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const res = await uploadFile(file);
      onChange(res.url);
    } catch (err) {
      toast.error("Caricamento non riuscito");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-brand-blue-deep/25 bg-white" data-testid="cover-picker">
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} data-testid="cover-input" />
      {url ? <img src={url} alt="Copertina" className="aspect-[21/9] w-full object-cover" /> : <div className="aspect-[21/9] w-full bg-brand-pink-soft/40" />}
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} data-testid="cover-upload-button"
        className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold shadow">
        <ImagePlus className="size-4" /> {busy ? "Caricamento…" : url ? "Cambia copertina" : "Aggiungi copertina"}
      </button>
    </div>
  );
};

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const [searchParams] = useSearchParams();
  const initialCountry = searchParams.get("destinazione") === "about"
    ? "about"
    : (searchParams.get("paese") || "albania");
  const [form, setForm] = useState(isNew ? { ...EMPTY, country: initialCountry } : null);
  const [countries, setCountries] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    let alive = true;
    api.get("/countries")
      .then((r) => {
        if (!alive) return;
        const list = Array.isArray(r.data) ? r.data : r.data?.items || [];
        setCountries(list);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (isNew) return undefined;
    let alive = true;
    api.get(`/articles/by-id/${id}`)
      .then((r) => { if (alive) setForm({ ...EMPTY, ...r.data }); })
      .catch(() => { toast.error("Articolo non trovato"); navigate("/mappa"); });
    return () => { alive = false; };
  }, [id, isNew, navigate]);

  const save = async () => {
    if (!form.title.trim()) return toast.error("Aggiungi un titolo");
    setSaving(true);
    try {
      const body = {
        title: form.title,
        excerpt: form.excerpt,
        cover_url: form.cover_url,
        content_html: form.content_html,
        published: form.published,
        country: form.country,
      };
      const { data } = isNew ? await api.post("/articles", body) : await api.put(`/articles/${id}`, body);
      toast.success(
        data.published
          ? (data.country === "about" ? "Manifesto pubblicato nella pagina About" : "Articolo pubblicato")
          : "Bozza salvata"
      );
      setForm({ ...EMPTY, ...data });
      if (isNew) navigate(`/scrivi/${data.id}`, { replace: true });
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Eliminare questo articolo?")) return;
    try {
      await api.delete(`/articles/${id}`);
      toast.success("Articolo eliminato");
      navigate(form.country === "about" ? "/about" : `/${form.country}`);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  if (!form) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;

  const isAbout = form.country === "about";
  const backUrl = isAbout ? "/about" : `/${form.country}`;
  const viewUrl = isAbout ? "/about" : `/${form.country}/${form.slug}`;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="editor-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={backUrl} className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-pink" data-testid="editor-back-link">
          <ArrowLeft className="size-4" /> {isAbout ? "Torna ad About" : "Torna ai racconti"}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <span className="text-brand-blue-deep/70">Dove pubblicare:</span>
            <select
              value={form.country}
              onChange={(e) => set("country")(e.target.value)}
              data-testid="editor-destination-select"
              className="rounded-full border border-brand-blue-deep/20 bg-white px-3.5 py-1.5 text-sm font-semibold text-brand-blue-deep outline-none focus:border-brand-pink"
            >
              <option value="about">About (Post manifesto)</option>
              {countries.map((c) => (
                <option key={c.slug || c.id || c.name} value={c.slug}>
                  Paese: {c.name}
                </option>
              ))}
              {!countries.some((c) => c.slug === form.country) && form.country !== "about" && (
                <option value={form.country}>Paese: {form.country}</option>
              )}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Switch checked={form.published} onCheckedChange={set("published")} data-testid="editor-publish-switch" />
            {form.published ? "Pubblicato" : "Bozza"}
          </label>
          {!isNew && (isAbout || form.slug) && (
            <Link to={viewUrl} className="inline-flex items-center gap-2 rounded-full border border-brand-blue-deep/20 px-4 py-2 text-sm font-semibold" data-testid="editor-view-link">
              <Eye className="size-4" /> Vedi
            </Link>
          )}
          {!isNew && (
            <button type="button" onClick={remove} className="inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600" data-testid="editor-delete-button">
              <Trash2 className="size-4" /> Elimina
            </button>
          )}
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-white hover:bg-brand-pink-dark disabled:opacity-60" data-testid="editor-save-button">
            <Save className="size-4" /> {saving ? "Salvataggio…" : "Salva"}
          </button>
        </div>
      </div>

      <div className="mt-8"><CoverPicker url={form.cover_url} onChange={set("cover_url")} /></div>
      <input value={form.title} onChange={(e) => set("title")(e.target.value)} placeholder="Titolo dell'articolo" data-testid="editor-title-input"
        className="mt-8 w-full bg-transparent font-display text-4xl outline-none placeholder:text-brand-blue-deep/30 sm:text-5xl" />
      <textarea value={form.excerpt} onChange={(e) => set("excerpt")(e.target.value)} rows={2} placeholder="Breve introduzione (si vede nell'elenco degli articoli)" data-testid="editor-excerpt-input"
        className="mt-3 w-full resize-none bg-transparent text-lg text-brand-blue-deep/75 outline-none placeholder:text-brand-blue-deep/30" />
      <div className="mt-6">
        <RichEditor initialHtml={form.content_html} onChange={set("content_html")} />
      </div>
    </section>
  );
}
