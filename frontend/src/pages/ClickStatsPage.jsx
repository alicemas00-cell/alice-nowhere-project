import { useEffect, useState } from "react";
import { ExternalLink, MousePointerClick } from "lucide-react";
import { api, formatDate } from "@/lib/api";

const PERIODS = [{ v: 7, l: "7 giorni" }, { v: 30, l: "30 giorni" }, { v: 0, l: "Sempre" }];
const SOURCES = { articolo: "Testo articolo", prodotti: "Prodotti consigliati", zaino: "Zaino" };

export default function ClickStatsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    api.get("/clicks/stats", { params: { days } })
      .then((r) => { if (alive) setData({ total: r.data?.total ?? 0, items: Array.isArray(r.data?.items) ? r.data.items : [] }); })
      .catch(() => { if (alive) setData({ total: 0, items: [] }); });
    return () => { alive = false; };
  }, [days]);

  const max = Math.max(1, ...(data?.items || []).map((i) => i.count));

  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="click-stats-page">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Area autrice</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Clic sui link affiliati</h1>
      <p className="mt-3 text-brand-blue-deep/70">Quali prodotti interessano di più ai lettori. I tuoi clic, quando hai fatto l'accesso, non vengono contati.</p>
      <div className="mt-8 flex flex-wrap items-center gap-2" data-testid="click-stats-periods">
        {PERIODS.map((p) => (
          <button key={p.v} type="button" onClick={() => setDays(p.v)} data-testid={`click-period-${p.v}`}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${days === p.v ? "bg-brand-blue-deep text-white" : "border border-brand-blue-deep/20 hover:border-brand-pink"}`}>{p.l}</button>
        ))}
        {data && <span className="ml-auto inline-flex items-center gap-2 font-semibold" data-testid="click-stats-total"><MousePointerClick className="size-4 text-brand-pink" /> {data.total} clic in totale</span>}
      </div>
      {data === null && <p className="mt-8">Caricamento…</p>}
      {data?.items.length === 0 && <p className="mt-8 rounded-2xl bg-brand-pink-soft/60 p-8 text-lg" data-testid="click-stats-empty">Ancora nessun clic in questo periodo.</p>}
      <ol className="mt-8 space-y-3" data-testid="click-stats-list">
        {data?.items.map((it, i) => (
          <li key={it.url} className="relative overflow-hidden rounded-2xl border border-brand-blue-deep/10 bg-white p-4" data-testid={`click-row-${i}`}>
            <div className="absolute inset-y-0 left-0 bg-brand-pink-soft/60" style={{ width: `${(it.count / max) * 100}%` }} />
            <div className="relative flex items-start gap-4">
              <span className="font-display text-4xl leading-none text-brand-pink">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl leading-tight">{it.label || "Link senza nome"}</p>
                <a href={it.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm text-brand-blue hover:underline"><ExternalLink className="size-3.5 shrink-0" /> <span className="truncate">{it.url}</span></a>
                <p className="mt-1 text-xs text-brand-blue-deep/70">
                  {it.sources.map((s) => SOURCES[s] || s).join(", ")}{it.pages.length > 0 && ` · ${it.pages.join(", ")}`} · ultimo clic {formatDate(it.last)}
                </p>
              </div>
              <span className="shrink-0 text-right"><span className="block text-3xl font-bold" data-testid={`click-count-${i}`}>{it.count}</span><span className="text-xs text-brand-blue-deep/60">clic</span></span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
