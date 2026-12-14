import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export const CONSENT_STORAGE_KEY = "anhp_cookie_consent";
export const CONSENT_EVENT_NAME = "anhp:consent-updated";
export const OPEN_BANNER_EVENT_NAME = "anhp:open-cookie-banner";

const DEFAULT_PREFS = {
  necessary: true,
  analytics: false,
  media: false,
  updatedAt: null,
};

export function readConsentPrefs() {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    if (raw === "all" || raw === "granted") {
      return { necessary: true, analytics: true, media: true };
    }
    if (raw === "rejected" || raw === "denied") {
      return { necessary: true, analytics: false, media: false };
    }
    const parsed = JSON.parse(raw);
    return {
      necessary: true,
      analytics: Boolean(parsed?.analytics),
      media: Boolean(parsed?.media),
    };
  } catch {
    return null;
  }
}

export function hasConsentCategory(category) {
  if (category === "necessary") return true;
  const prefs = readConsentPrefs();
  if (!prefs) return false;
  return Boolean(prefs[category]);
}

export function openCookieBanner() {
  window.dispatchEvent(new CustomEvent(OPEN_BANNER_EVENT_NAME));
}

export function CookieBanner() {
  const [visible, setVisible] = useState(() => readConsentPrefs() === null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(
    () => readConsentPrefs()?.analytics ?? false
  );
  const [mediaEnabled, setMediaEnabled] = useState(
    () => readConsentPrefs()?.media ?? false
  );

  useEffect(() => {
    const handleOpen = () => {
      const current = readConsentPrefs() || DEFAULT_PREFS;
      setAnalyticsEnabled(current.analytics);
      setMediaEnabled(current.media);
      setCustomizeOpen(true);
      setVisible(true);
    };
    window.addEventListener(OPEN_BANNER_EVENT_NAME, handleOpen);
    return () => window.removeEventListener(OPEN_BANNER_EVENT_NAME, handleOpen);
  }, []);

  const savePrefs = (nextAnalytics, nextMedia) => {
    const payload = {
      necessary: true,
      analytics: Boolean(nextAnalytics),
      media: Boolean(nextMedia),
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
      if (!payload.analytics) {
        localStorage.removeItem("anhp_vid");
      }
    } catch {
      // ignora errori di storage
    }
    setAnalyticsEnabled(payload.analytics);
    setMediaEnabled(payload.media);
    setCustomizeOpen(false);
    setVisible(false);
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: payload }));
  };

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-blue-deep/15 bg-paper/95 p-4 shadow-2xl backdrop-blur-md sm:p-6"
      role="dialog"
      aria-live="polite"
      aria-label="Preferenze cookie e privacy"
      data-testid="cookie-banner"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
              Cookie &amp; Privacy
            </p>
            <h2 className="mt-1 text-lg font-bold text-brand-blue-deep sm:text-xl">
              Gestisci le tue preferenze sul sito
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brand-blue-deep/80">
              Utilizziamo strumenti tecnici necessari al funzionamento del sito e, solo con il tuo consenso,
              identificativi statistici per le visite/clic e il caricamento di contenuti esterni come i video di YouTube.
              I normali link affiliati non installano cookie finché non scegli di aprirli. Maggiori dettagli nella{" "}
              <Link
                to="/privacy-policy"
                onClick={() => setVisible(false)}
                className="font-semibold text-brand-pink underline hover:text-brand-pink-dark"
              >
                Privacy &amp; Cookie Policy
              </Link>
              .
            </p>
          </div>

          {customizeOpen && (
            <div className="grid gap-3 rounded-2xl border border-brand-blue-deep/15 bg-white/80 p-4 sm:grid-cols-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-brand-blue-deep">Tecnici</p>
                  <p className="mt-0.5 text-xs text-brand-blue-deep/70">
                    Sempre attivi per sicurezza, navigazione e salvataggio preferenze.
                  </p>
                </div>
                <span className="rounded-full bg-brand-blue-deep/10 px-2.5 py-1 text-xs font-semibold text-brand-blue-deep">
                  Attivi
                </span>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-brand-blue-deep">Statistiche</p>
                  <p className="mt-0.5 text-xs text-brand-blue-deep/70">
                    ID visitatore anonimizzato per analizzare visite e clic interni.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 size-4 accent-brand-pink"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-brand-blue-deep">Video YouTube</p>
                  <p className="mt-0.5 text-xs text-brand-blue-deep/70">
                    Abilita il caricamento diretto dei player video incorporati di YouTube.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={mediaEnabled}
                  onChange={(e) => setMediaEnabled(e.target.checked)}
                  className="mt-1 size-4 accent-brand-pink"
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => savePrefs(false, false)}
              className="rounded-full border border-brand-blue-deep/25 bg-white px-4 py-2 text-sm font-semibold text-brand-blue-deep transition hover:bg-brand-blue-deep/5"
              data-testid="cookie-reject"
            >
              Rifiuta
            </button>
            <button
              type="button"
              onClick={() => setCustomizeOpen((prev) => !prev)}
              className="rounded-full border border-brand-blue-deep/25 bg-white px-4 py-2 text-sm font-semibold text-brand-blue-deep transition hover:bg-brand-blue-deep/5"
              data-testid="cookie-customize"
            >
              {customizeOpen ? "Chiudi opzioni" : "Personalizza"}
            </button>
            {customizeOpen ? (
              <button
                type="button"
                onClick={() => savePrefs(analyticsEnabled, mediaEnabled)}
                className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-pink-dark"
                data-testid="cookie-save"
              >
                Salva preferenze
              </button>
            ) : (
              <button
                type="button"
                onClick={() => savePrefs(true, true)}
                className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-pink-dark"
                data-testid="cookie-accept-all"
              >
                Accetta tutti
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
