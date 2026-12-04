import { useEffect, useState } from "react";
import { photos as defaultPhotos } from "../lib/site-content";

const RAW_API_BASE =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) ||
  "https://alice-nowhere-project.onrender.com";

const API_BASE = String(RAW_API_BASE).replace(/\/+$/, "");

function apiUrl(path) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/api/") && API_BASE) return `${API_BASE}${url}`;
  return url;
}

export default function HomeGalleryEditor() {
  const [affiliateNotice, setAffiliateNotice] = useState(
    "Questa pagina contiene link affiliati: se acquisti, ricevo una piccola commissione senza costi per te."
  );
  const [items, setItems] = useState(() =>
    defaultPhotos.map((p) => ({ src: p.src, alt: p.alt || "", caption: p.caption || "" }))
  );
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetch(apiUrl("/api/settings"), { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.affiliate_notice) setAffiliateNotice(data.affiliate_notice);
        if (Array.isArray(data.gallery_photos) && data.gallery_photos.length > 0) {
          setItems(
            data.gallery_photos.map((p) => ({
              src: p.src || "",
              alt: p.alt || "",
              caption: p.caption || "",
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateField = (index, field, value) => {
    setStatusMsg("");
    setErrorMsg("");
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const handleFileUpload = async (index, file) => {
    if (!file) return;
    setUploadingIndex(index);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(apiUrl("/api/upload"), {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Errore durante il caricamento della foto");
      }
      if (!data.url) {
        throw new Error("Il server non ha restituito l'URL dell'immagine");
      }
      updateField(index, "src", data.url);
      setStatusMsg(`Foto ${index + 1} caricata. Ricordati di cliccare su "Salva galleria Home".`);
    } catch (err) {
      setErrorMsg(err.message || "Errore durante il caricamento");
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch(apiUrl("/api/settings"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          affiliate_notice: affiliateNotice,
          gallery_photos: items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Errore durante il salvataggio");
      }
      if (Array.isArray(data.gallery_photos) && data.gallery_photos.length > 0) {
        setItems(data.gallery_photos);
      }
      setStatusMsg("Foto e didascalie della Home salvate.");
    } catch (err) {
      setErrorMsg(err.message || "Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
      <div>
        <h3 className="text-lg font-bold">Galleria e didascalie in Home</h3>
        <p className="text-sm text-slate-600">
          Carica nuove immagini o modifica liberamente didascalie e testi alternativi dei riquadri in Home.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.map((item, idx) => (
          <div key={idx} className="space-y-3 rounded-lg border border-slate-200 p-3">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Riquadro {idx + 1}</span>
              {uploadingIndex === idx && <span>Caricamento...</span>}
            </div>

            {item.src && (
              <img
                src={resolveAssetUrl(item.src)}
                alt={item.alt || item.caption || `Anteprima ${idx + 1}`}
                className="aspect-[4/3] w-full rounded object-cover"
              />
            )}

            <label className="block text-xs font-medium text-slate-700">
              Sostituisci foto
              <input
                type="file"
                accept="image/*"
                disabled={uploadingIndex === idx || saving}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  handleFileUpload(idx, f);
                }}
                className="mt-1 block w-full text-xs text-slate-600"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Didascalia
              <input
                type="text"
                value={item.caption}
                onChange={(e) => updateField(idx, "caption", e.target.value)}
                placeholder="Scrivi la didascalia..."
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700">
              Testo alternativo (alt)
              <input
                type="text"
                value={item.alt}
                onChange={(e) => updateField(idx, "alt", e.target.value)}
                placeholder="Descrizione per accessibilità..."
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </div>
        ))}
      </div>

      {errorMsg && <p className="text-sm font-medium text-red-600">{errorMsg}</p>}
      {statusMsg && <p className="text-sm font-medium text-emerald-700">{statusMsg}</p>}

      <button
        type="submit"
        disabled={saving || uploadingIndex !== null}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {saving ? "Salvataggio..." : "Salva galleria Home"}
      </button>
    </form>
  );
}
