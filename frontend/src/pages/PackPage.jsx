import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Download, PenLine, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { hasAffiliate, useAffiliateNotice } from "@/lib/countries";
import { downloadPackPdf } from "@/lib/packPdf";
import { ArticleBody } from "@/components/ArticleBody";
import { Lightbox } from "@/components/Lightbox";
import { AffiliateNotice } from "@/components/AffiliateNotice";
import { PackItemCard } from "@/components/PackItemCard";

const readTicks = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch (e) {
    return [];
  }
};

export default function PackPage() {
  const { country: slug } = useParams();
  const { user } = useAuth();
  const notice = useAffiliateNotice();
  const storeKey = `zaino-spunte-${slug}`;
  const [country, setCountry] = useState(null);
  const [page, setPage] = useState(null);
  const [missing, setMissing] = useState(false);
  const [ticks, setTicks] = useState(() => readTicks(storeKey));
  const [lightbox, setLightbox] = useState(null);
  const [busy, setBusy] = useState(false);
  const openLightbox = useCallback((images, index) => setLightbox({ images, index }), []);

  useEffect(() => {
    let alive = true;
    Promise.all([api.get(`/countries/${slug}`), api.get(`/pages/zaino-${slug}`)])
      .then(([c, p]) => { if (alive) { setCountry(c.data); setPage(p.data); } })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [slug, user]);

  useEffect(() => { localStorage.setItem(storeKey, JSON.stringify(ticks)); }, [ticks, storeKey]);

  if (missing) return <section className="mx-auto max-w-3xl px-5 pb-24 pt-36"><h1 className="text-4xl">Zaino non trovato</h1><Link to="/cosa-porto-con-me" className="mt-6 inline-flex font-semibold text-brand-pink">Torna agli zaini</Link></section>;
  if (!page || !country) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;

  const sections = (Array.isArray(page.sections) ? page.sections : []).filter((s) => s.items?.length);
  const all = sections.flatMap((s) => s.items);
  const done = all.filter((it) => ticks.includes(it.id)).length;
  const photos = all.filter((it) => it.photo_url).map((it) => ({ src: it.photo_url, caption: it.name }));
  const toggle = (id) => setTicks((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const showNotice = all.some((it) => it.affiliate_url) || hasAffiliate(page.intro_html);

  const pdf = async () => {
    setBusy(true);
    try {
      await downloadPackPdf({ title: page.title, sections, notice, fileName: `zaino-${slug}.pdf` });
    } catch (e) {
      toast.error("Non sono riuscita a creare il PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-5 pb-28 pt-32" data-testid="pack-page">
      <Link to="/cosa-porto-con-me" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-pink hover:underline" data-testid="pack-back-link"><ArrowLeft className="size-4" /> Tutti gli zaini</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Lettera {country.letter} · Lo zaino</p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl" data-testid="pack-title">{page.title}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {all.length > 0 && (
            <button type="button" onClick={pdf} disabled={busy} className="inline-flex items-center gap-2 rounded-full border-2 border-brand-blue-deep px-5 py-2.5 font-semibold transition-colors hover:bg-brand-blue-deep hover:text-white disabled:opacity-60" data-testid="pack-pdf-button">
              <Download className="size-4" /> {busy ? "Preparo il PDF…" : "Scarica la lista (PDF)"}
            </button>
          )}
          {user && (
            <Link to={`/scrivi/pagina/zaino-${slug}`} className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-3 font-semibold text-white hover:bg-brand-pink-dark" data-testid="pack-edit-button">
              <PenLine className="size-4" /> Modifica zaino
            </Link>
          )}
        </div>
      </div>
      {showNotice && <AffiliateNotice className="mt-8 max-w-3xl" />}
      {page.intro_html && <div className="max-w-3xl"><ArticleBody html={page.intro_html} onOpen={openLightbox} testId="pack-intro" /></div>}
      {all.length === 0 && <p className="mt-10 rounded-2xl bg-brand-pink-soft/60 p-8 text-lg" data-testid="pack-empty">Lo zaino per {country.name} è ancora in preparazione.</p>}

      {all.length > 0 && (
        <div className="sticky top-[104px] z-20 mt-12 flex flex-wrap items-center justify-between gap-3 rounded-full bg-brand-blue-deep px-6 py-3 text-white sm:top-[84px]" data-testid="pack-progress">
          <span className="font-semibold"><span className="text-brand-pink-soft">{done}</span> di {all.length} nello zaino</span>
          <span className="hidden text-sm text-white/75 md:inline">Le spunte restano salvate su questo dispositivo.</span>
          {done > 0 && (
            <button type="button" onClick={() => setTicks([])} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink-soft hover:underline" data-testid="pack-reset"><RotateCcw className="size-4" /> Ricomincia</button>
          )}
        </div>
      )}

      {sections.map((s, si) => {
        const sDone = s.items.filter((it) => ticks.includes(it.id)).length;
        return (
          <div key={s.id} className="mt-14" data-testid={`pack-section-${si}`}>
            <div className="flex items-baseline justify-between gap-4 border-b border-brand-blue-deep/10 pb-3">
              <h2 className="text-3xl sm:text-4xl">{s.title || "Varie"}</h2>
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${sDone === s.items.length ? "bg-brand-pink text-white" : "bg-brand-pink-soft text-brand-pink-dark"}`} data-testid={`pack-section-count-${si}`}>{sDone}/{s.items.length}</span>
            </div>
            <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {s.items.map((it, i) => (
                <PackItemCard key={it.id} item={it} i={i} testId={`pack-item-${si}-${i}`} checked={ticks.includes(it.id)} onToggle={() => toggle(it.id)}
                  onPhoto={() => openLightbox(photos, Math.max(0, photos.findIndex((p) => p.src === it.photo_url)))} />
              ))}
            </ul>
          </div>
        );
      })}
      {lightbox && <Lightbox images={lightbox.images} index={lightbox.index} onIndex={(index) => setLightbox((l) => ({ ...l, index }))} onClose={() => setLightbox(null)} />}
    </section>
  );
}
