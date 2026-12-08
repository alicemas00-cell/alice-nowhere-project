import { useEffect, useState } from "react";
import { Eye, ExternalLink, MousePointerClick, Users } from "lucide-react";
import { api, formatDate } from "@/lib/api";

const PERIODS = [{ v: 7, l: "7 giorni" }, { v: 30, l: "30 giorni" }, { v: 0, l: "Sempre" }];
const SOURCES = { articolo: "Testo articolo", prodotti: "Prodotti consigliati", zaino: "Zaino" };

const pathLabel = (path) => {
  if (!path || path === "/") return "Home";
  if (path === "/about") return "About · Manifesto";
  if (path === "/mappa") return "Mappa A-Z";
  if (path === "/cosa-porto-con-me") return "Cosa porto con me";
  if (path === "/galleria") return "Galleria";
  return path;
};

export default function ClickStatsPage() {
  const [days, setDays] = useState(30);
  const [clicksData, setClicksData] = useState(null);
  const [viewsData, setViewsData] = useState(null);

  useEffect(() => {
    let alive = true;
    setClicksData(null);
    setViewsData(null);

    api.get("/clicks/stats", { params: { days } })
      .then((r) => {
        if (alive) {
          setClicksData({
            total: r.data?.total ?? 0,
            items: Array.isArray(r.data?.items) ? r.data.items : [],
          });
        }
      })
      .catch(() => {
        if (alive) setClicksData({ total: 0, items: [] });
      });

    api.get("/views/stats", { params: { days } })
      .then((r) => {
        if (alive) {
          setViewsData({
            total_views: r.data?.total_views ?? 0,
            unique_visitors: r.data?.unique_visitors ?? 0,
            pages: Array.isArray(r.data?.pages) ? r.data.pages : [],
            daily: Array.isArray(r.data?.daily) ? r.data.daily : [],
          });
        }
      })
      .catch(() => {
        if (alive) setViewsData({ total_views: 0, unique_visitors: 0, pages: [], daily: [] });
      });

    return () => { alive = false; };
  }, [days]);

  const maxClick = Math.max(1, ...(clicksData?.items || []).map((i) => i.count));
  const maxPage = Math.max(1, ...(viewsData?.pages || []).map((p) => p.count));

  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="click-stats-page">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Area autrice</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Statistiche del blog</h1>
      <p className="mt-3 text-brand-blue-deep/70">
        Accessi alle pagine e clic sui link affiliati. Le tue visite e i tuoi clic, quando sei loggata, non vengono conteggiati.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-2" data-testid="click-stats-periods">
        {PERIODS.map((p) => (
          <button
            key={p.v}
            type="button"
            onClick={() => setDays(p.v)}
            data-testid={`click-period-${p.v}`}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              days === p.v
                ? "bg-brand-blue-deep text-white"
                : "border border-brand-blue-deep/20 hover:border-brand-pink"
            }`}
          >
            {p.l}
          </button>
        ))}
      </div>

      {/* SEZIONE VISITE */}
      <div className="mt-10 rounded-3xl border border-brand-blue-deep/10 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl">Visite al blog</h2>
          {viewsData && (
            <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-pink-soft/70 px-3.5 py-1.5">
                <Eye className="size-4 text-brand-pink" /> {viewsData.total_views} visite
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue-deep/5 px-3.5 py-1.5">
                <Users className="size-4 text-brand-pink" /> {viewsData.unique_visitors} visitatori unici
              </span>
            </div>
          )}
        </div>

        {viewsData === null && <p className="mt-6 text-brand-blue-deep/60">Caricamento visite…</p>}

        {viewsData?.pages.length === 0 && (
          <p className="mt-6 rounded-2xl bg-brand-pink-soft/50 p-6 text-brand-blue-deep/80">
            Ancora nessuna visita registrata in questo periodo.
          </p>
        )}

        {viewsData?.pages.length > 0 && (
          <ul className="mt-6 space-y-2.5">
            {viewsData.pages.map((p, idx) => (
              <li
                key={p.path}
                className="relative overflow-hidden rounded-xl border border-brand-blue-deep/10 px-4 py-3"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-brand-pink-soft/50"
                  style={{ width: `${(p.count / maxPage) * 100}%` }}
                />
                <div className="relative flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{pathLabel(p.path)}</p>
                    <p className="truncate text-xs text-brand-blue-deep/65">
                      {p.path} · ultima visita {formatDate(p.last)}
                    </p>
                  </div>
                  <span className="shrink-0 text-right">
                    <span className="text-xl font-bold">{p.count}</span>
                    <span className="ml-1 text-xs text-brand-blue-deep/60">visite</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {viewsData?.daily.length > 0 && (
          <div className="mt-6 border-t border-brand-blue-deep/10 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-blue-deep/60">
              Andamento giornaliero
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {viewsData.daily.map((d) => (
                <div
                  key={d.day}
                  className="rounded-xl border border-brand-blue-deep/10 bg-paper px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold">{d.day}</span>:{" "}
                  <span className="font-bold text-brand-pink">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SEZIONE CLIC AFFILIATI */}
      <div className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl">Clic sui link affiliati</h2>
          {clicksData && (
            <span
              className="inline-flex items-center gap-2 font-semibold"
              data-testid="click-stats-total"
            >
              <MousePointerClick className="size-4 text-brand-pink" /> {clicksData.total} clic in totale
            </span>
          )}
        </div>

        {clicksData === null && <p className="mt-6">Caricamento…</p>}
        {clicksData?.items.length === 0 && (
          <p
            className="mt-6 rounded-2xl bg-brand-pink-soft/60 p-8 text-lg"
            data-testid="click-stats-empty"
          >
            Ancora nessun clic in questo periodo.
          </p>
        )}

        <ol className="mt-6 space-y-3" data-testid="click-stats-list">
          {clicksData?.items.map((it, i) => (
            <li
              key={it.url}
              className="relative overflow-hidden rounded-2xl border border-brand-blue-deep/10 bg-white p-4"
              data-testid={`click-row-${i}`}
            >
              <div
                className="absolute inset-y-0 left-0 bg-brand-pink-soft/60"
                style={{ width: `${(it.count / maxClick) * 100}%` }}
              />
              <div className="relative flex items-start gap-4">
                <span className="font-display text-4xl leading-none text-brand-pink">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-2xl leading-tight">{it.label || "Link senza nome"}</p>
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm text-brand-blue hover:underline"
                  >
                    <ExternalLink className="size-3.5 shrink-0" />{" "}
                    <span className="truncate">{it.url}</span>
                  </a>
                  <p className="mt-1 text-xs text-brand-blue-deep/70">
                    {it.sources.map((s) => SOURCES[s] || s).join(", ")}
                    {it.pages.length > 0 && ` · ${it.pages.join(", ")}`} · ultimo clic{" "}
                    {formatDate(it.last)}
                  </p>
                </div>
                <span className="shrink-0 text-right">
                  <span className="block text-3xl font-bold" data-testid={`click-count-${i}`}>
                    {it.count}
                  </span>
                  <span className="text-xs text-brand-blue-deep/60">clic</span>
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
