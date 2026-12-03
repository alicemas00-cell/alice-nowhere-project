import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { api, formatDate } from "@/lib/api";

const Highlight = ({ text, q }) => {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return text;
  return <>{text.slice(0, i)}<mark className="rounded bg-brand-pink-soft px-0.5 text-brand-blue-deep">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
};

export const SearchDialog = () => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults(null); return undefined; }
    let alive = true;
    const t = setTimeout(() => {
      api.get("/search", { params: { q: term } })
        .then((r) => { if (alive) setResults(Array.isArray(r.data) ? r.data : []); })
        .catch(() => { if (alive) setResults([]); });
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = () => setOpen(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Cerca nei racconti" data-testid="search-open-button"
        className="grid size-9 place-items-center rounded-full border border-brand-blue-deep/15 transition-colors hover:border-brand-pink hover:text-brand-pink">
        <Search className="size-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-2xl border-0 bg-paper p-0 [&>button]:hidden" data-testid="search-dialog" data-lenis-prevent>
          <DialogTitle className="sr-only">Cerca nei racconti</DialogTitle>
          <div className="flex items-center gap-3 border-b border-brand-blue-deep/10 px-5 py-4">
            <Search className="size-5 shrink-0 text-brand-pink" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca tra i racconti di tutti i paesi…" data-testid="search-input"
              className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-brand-blue-deep/40" />
            <button type="button" onClick={close} aria-label="Chiudi ricerca" className="rounded-full p-1 hover:bg-brand-pink-soft" data-testid="search-close-button"><X className="size-5" /></button>
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-3" data-testid="search-results">
            {results === null && <p className="px-3 py-6 text-center text-sm text-brand-blue-deep/60">Scrivi almeno 2 lettere: un luogo, un piatto, un ricordo…</p>}
            {results?.length === 0 && <p className="px-3 py-6 text-center text-sm text-brand-blue-deep/60" data-testid="search-empty">Nessun racconto trovato per “{q.trim()}”.</p>}
            {results?.map((r) => (
              <Link key={r.slug} to={`/${r.country}/${r.slug}`} onClick={close} data-testid={`search-result-${r.slug}`}
                className="flex gap-3 rounded-xl p-3 transition-colors hover:bg-white">
                <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-brand-pink-soft">
                  {r.cover_url && <img src={r.cover_url} alt="" className="size-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand-pink">{r.letter} · {r.country_name} · {formatDate(r.created_at)}{!r.published && " · Bozza"}</p>
                  <p className="mt-0.5 font-display text-xl leading-tight"><Highlight text={r.title} q={q.trim()} /></p>
                  {r.snippet && <p className="mt-1 line-clamp-2 text-sm text-brand-blue-deep/70"><Highlight text={r.snippet} q={q.trim()} /></p>}
                </div>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
