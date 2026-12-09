import { useCallback, useEffect, useState } from "react";
import { Download, Eye, ExternalLink, Mail, MousePointerClick, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { api, formatDate } from "@/lib/api";

const PERIODS = [{ v: 7, l: "7 giorni" }, { v: 30, l: "30 giorni" }, { v: 0, l: "Sempre" }];
const SOURCES = { articolo: "Testo articolo", prodotti: "Prodotti consigliati", zaino: "Zaino" };
const CONTACT_SOURCES = { newsletter: "Cartolina / Newsletter", comment: "Commento" };

const pathLabel = (path) => {
  if (!path || path === "/") return "Home";
  if (path === "/about") return "About · Manifesto";
  if (path === "/mappa") return "Mappa A-Z";
  if (path === "/cosa-porto-con-me") return "Cosa porto con me";
  if (path === "/galleria") return "Galleria";
  return path;
};

const csvEscape = (value) => {
  const str = String(value ?? "");
  if (/[",\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const VAPID_PUBLIC_KEY = (process.env.REACT_APP_VAPID_PUBLIC_KEY || "").trim();

function urlBase64ToUint8Array(base64String) {
  const clean = base64String.trim().replace(/\s+/g, "");
  const padding = "=".repeat((4 - (clean.length % 4)) % 4);
  const base64 = (clean + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const isStandaloneMode = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

export default function ClickStatsPage() {
  const [days, setDays] = useState(30);
  const [clicksData, setClicksData] = useState(null);
  const [viewsData, setViewsData] = useState(null);

  const [contacts, setContacts] = useState(null);
  const [onlyNewsletter, setOnlyNewsletter] = useState(false);
  const [pushStatus, setPushStatus] = useState("idle"); // "idle" | "loading" | "active" | "denied" | "unsupported"
  const [pushMessage, setPushMessage] = useState("");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushStatus("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setPushStatus("denied");
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (sub) setPushStatus("active");
      })
      .catch(() => {});
  }, []);

  const handleEnableNotifications = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushStatus("unsupported");
      setPushMessage("Questo browser non supporta le notifiche push.");
      return;
    }
    if (!isStandaloneMode()) {
      setPushMessage("Apri il sito dall'icona salvata sulla schermata Home dell'iPhone per attivare le notifiche.");
      return;
    }
    if (!VAPID_PUBLIC_KEY) {
      setPushMessage("Manca REACT_APP_VAPID_PUBLIC_KEY nella configurazione del frontend.");
      return;
    }

    setPushStatus("loading");
    setPushMessage("");

    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushStatus(permission === "denied" ? "denied" : "idle");
        setPushMessage("Permesso notifiche non concesso.");
        return;
      }

      const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      if (applicationServerKey.length !== 65 || applicationServerKey[0] !== 4) {
      setPushStatus("idle");
      setPushMessage(
        `Chiave VAPID non valida in runtime (len=${applicationServerKey.length}, b0=${applicationServerKey[0]}, rawLen=${VAPID_PUBLIC_KEY.length}, start=${VAPID_PUBLIC_KEY.slice(0, 6)}). Verifica REACT_APP_VAPID_PUBLIC_KEY su Vercel.`
      );
      return;
      }
      
      const existingSub = await registration.pushManager.getSubscription();
      const subscription =
        existingSub ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        }));

      await api.post("/push/subscribe", subscription.toJSON());
      setPushStatus("active");
      setPushMessage("Notifiche attive su questo iPhone per i nuovi commenti.");
      } catch (err) {
      setPushStatus("idle");
      const detail =
        err?.response?.data?.detail ||
        (err?.name ? `${err.name}: ${err.message}` : err?.message) ||
        "Impossibile attivare le notifiche al momento.";
      setPushMessage(`${detail} (keyLen=${VAPID_PUBLIC_KEY.length})`);
    }
  };
  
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

  const loadContacts = useCallback(async (filterNewsletter = onlyNewsletter) => {
    try {
      const r = await api.get("/contacts", {
        params: filterNewsletter ? { only_newsletter: true } : {},
      });
      setContacts(Array.isArray(r.data) ? r.data : []);
    } catch {
      setContacts([]);
    }
  }, [onlyNewsletter]);

  useEffect(() => {
    let alive = true;
    setContacts(null);
    api.get("/contacts", {
      params: onlyNewsletter ? { only_newsletter: true } : {},
    })
      .then((r) => {
        if (alive) setContacts(Array.isArray(r.data) ? r.data : []);
      })
      .catch(() => {
        if (alive) setContacts([]);
      });
    return () => { alive = false; };
  }, [onlyNewsletter]);

  const handleDeleteContact = async (contactId, email) => {
    if (!window.confirm(`Rimuovere ${email} dall'elenco contatti?`)) return;
    try {
      await api.delete(`/contacts/${contactId}`);
      setContacts((prev) => (Array.isArray(prev) ? prev.filter((c) => c.id !== contactId) : []));
      toast.success("Contatto rimosso");
    } catch {
      toast.error("Errore durante l'eliminazione del contatto");
    }
  };

  const handleExportCsv = () => {
    const list = Array.isArray(contacts) ? contacts : [];
    if (list.length === 0) {
      toast.error("Nessun contatto da esportare");
      return;
    }

    const headers = [
      "email",
      "nome",
      "sito_web",
      "newsletter_opt_in",
      "origini",
      "ultimo_articolo",
      "aggiornato_il",
    ];

    const rows = list.map((c) => [
      csvEscape(c.email),
      csvEscape(c.name),
      csvEscape(c.website),
      csvEscape(c.newsletter_opt_in ? "si" : "no"),
      csvEscape((c.sources || []).join("|")),
      csvEscape(c.article_slug),
      csvEscape(c.updated_at || c.created_at),
    ]);

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const tag = onlyNewsletter ? "newsletter" : "tutti-contatti";
    link.href = url;
    link.setAttribute("download", `alice-nowhere-${tag}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV scaricato");
  };

  const maxClick = Math.max(1, ...(clicksData?.items || []).map((i) => i.count));
  const maxPage = Math.max(1, ...(viewsData?.pages || []).map((p) => p.count));
  const newsletterCount = (contacts || []).filter((c) => c.newsletter_opt_in).length;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-40 pt-32" data-testid="click-stats-page">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Area autrice</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Statistiche del blog</h1>
      <p className="mt-3 text-brand-blue-deep/70">
        Accessi alle pagine e clic sui link affiliati. Le tue visite e i tuoi clic, quando sei loggata, non vengono conteggiati.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleEnableNotifications}
          disabled={pushStatus === "loading" || pushStatus === "active"}
          data-testid="enable-push-button"
          className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
        >
          {pushStatus === "active"
            ? "Notifiche attive su questo iPhone"
            : pushStatus === "loading"
            ? "Attivazione in corso…"
            : "Attiva notifiche"}
        </button>
        {pushMessage && (
          <p className="text-sm font-medium text-brand-blue-deep/80">{pushMessage}</p>
        )}
      </div>
      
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
            {viewsData.pages.map((p) => (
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

      {/* SEZIONE CONTATTI & NEWSLETTER */}
      <div className="mt-14 rounded-3xl border border-brand-blue-deep/10 bg-white p-6" data-testid="contacts-section">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Database contatti</p>
            <h2 className="mt-1 font-display text-3xl">Indirizzi email & newsletter</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyNewsletter(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                !onlyNewsletter
                  ? "bg-brand-blue-deep text-white"
                  : "border border-brand-blue-deep/20 hover:border-brand-pink"
              }`}
            >
              Tutti ({contacts?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setOnlyNewsletter(true)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                onlyNewsletter
                  ? "bg-brand-blue-deep text-white"
                  : "border border-brand-blue-deep/20 hover:border-brand-pink"
              }`}
            >
              Solo newsletter ({newsletterCount})
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-pink px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              <Download className="size-3.5" /> Scarica CSV
            </button>
          </div>
        </div>

        {contacts === null && (
          <p className="mt-6 text-sm text-brand-blue-deep/60">Caricamento contatti…</p>
        )}

        {contacts !== null && contacts.length === 0 && (
          <p className="mt-6 rounded-2xl bg-brand-pink-soft/40 p-6 text-sm text-brand-blue-deep/75">
            Nessun contatto salvato in questo elenco al momento.
          </p>
        )}

        {contacts !== null && contacts.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-brand-blue-deep/10 text-xs uppercase tracking-wider text-brand-blue-deep/60">
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Nome</th>
                  <th className="py-2.5 pr-4">Origine</th>
                  <th className="py-2.5 pr-4">Newsletter</th>
                  <th className="py-2.5 pr-4">Aggiornato</th>
                  <th className="py-2.5 text-right">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-blue-deep/10">
                {contacts.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="py-3 pr-4 font-medium text-brand-blue-deep">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3.5 shrink-0 text-brand-pink" />
                        <span>{c.email}</span>
                      </span>
                      {c.website && (
                        <p className="mt-0.5 text-xs text-brand-blue-deep/60">{c.website}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-brand-blue-deep/80">
                      {c.name || <span className="text-brand-blue-deep/40">—</span>}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {(c.sources || []).map((src) => (
                          <span
                            key={src}
                            className="rounded-full bg-brand-pink-soft/50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-blue-deep"
                          >
                            {CONTACT_SOURCES[src] || src}
                          </span>
                        ))}
                      </div>
                      {c.article_slug && (
                        <p className="mt-1 text-[11px] text-brand-blue-deep/55">
                          Articolo: {c.article_slug}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {c.newsletter_opt_in ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Sì
                        </span>
                      ) : (
                        <span className="rounded-full bg-brand-blue-deep/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-blue-deep/65">
                          Solo commento
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-xs text-brand-blue-deep/65">
                      {formatDate(c.updated_at || c.created_at)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(c.id, c.email)}
                        title="Elimina contatto"
                        className="rounded-lg p-1.5 text-brand-blue-deep/45 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
