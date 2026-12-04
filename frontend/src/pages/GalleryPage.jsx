import { useEffect, useState } from "react";
import { Check, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { photos as defaultPhotos } from "../lib/site-content";

const DEFAULT_NOTICE =
  "Questa pagina contiene link affiliati: se acquisti, ricevo una piccola commissione senza costi per te.";

const RAW_API_BASE =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) ||
  "https://alice-nowhere-project.onrender.com";

const API_BASE = String(RAW_API_BASE).replace(/\/+$/, "");

function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/api/") && API_BASE) return `${API_BASE}${url}`;
  return url;
}

export default function GalleryPage() {
  const { user } = useAuth();
  const [photos, setPhotos] = useState(defaultPhotos);
  const [affiliateNotice, setAffiliateNotice] = useState(DEFAULT_NOTICE);
  const [selected, setSelected] = useState(null);

  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState({ src: "", caption: "", alt: "" });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

useEffect(() => {
    let active = true;
    const url = API_BASE ? `${API_BASE}/api/settings` : "/api/settings";
    fetch(url, { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.affiliate_notice === "string" && data.affiliate_notice) {
          setAffiliateNotice(data.affiliate_notice);
        }
        if (Array.isArray(data.full_gallery_photos) && data.full_gallery_photos.length > 0) {
          setPhotos(data.full_gallery_photos);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const persistGallery = async (nextPhotos, confirmText = "Salvato!") => {
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const url = API_BASE ? `${API_BASE}/api/settings` : "/api/settings";
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          affiliate_notice: affiliateNotice,
          full_gallery_photos: nextPhotos,
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Errore ${res.status}${text ? `: ${text}` : " durante il salvataggio"}`);
      }
      const data = await res.json();
      const updatedList = Array.isArray(data.full_gallery_photos)
        ? data.full_gallery_photos
        : nextPhotos;
      setPhotos(updatedList);
      setSuccessMsg(confirmText);
      setEditingIndex(null);
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setErrorMsg(err.message || "Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    setErrorMsg("");
    setDraft({ src: "", caption: "", alt: "" });
    setEditingIndex(-1);
  };

  const openEditModal = (index) => {
    setErrorMsg("");
    const current = photos[index];
    setDraft({
      src: current?.src || "",
      caption: current?.caption || "",
      alt: current?.alt || "",
    });
    setEditingIndex(index);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const url = API_BASE ? `${API_BASE}/api/upload` : "/api/upload";
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) {
        throw new Error(`Caricamento non riuscito (errore ${res.status})`);
      }
      const data = await res.json();
      setDraft((prev) => ({ ...prev, src: data.url }));
    } catch (err) {
      setErrorMsg(err.message || "Errore durante l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!draft.src.trim()) {
      setErrorMsg("Inserisci o carica prima un'immagine.");
      return;
    }
    const cleanItem = {
      src: draft.src.trim(),
      caption: draft.caption.trim(),
      alt: (draft.alt || draft.caption).trim(),
    };
    const nextPhotos =
      editingIndex === -1
        ? [cleanItem, ...photos]
        : photos.map((item, idx) => (idx === editingIndex ? cleanItem : item));

    await persistGallery(
      nextPhotos,
      editingIndex === -1 ? "Foto aggiunta alla galleria!" : "Didascalia e foto aggiornate!"
    );
  };

  const handleDeleteItem = async () => {
    if (editingIndex === null || editingIndex < 0) return;
    const nextPhotos = photos.filter((_, idx) => idx !== editingIndex);
    await persistGallery(nextPhotos, "Foto rimossa dalla galleria.");
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-28">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-4xl md:text-5xl">Galleria</h1>
          <p className="mt-2 max-w-2xl text-brand-blue-deep/75">
            Tutti gli scatti e i momenti raccolti lungo il viaggio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {successMsg && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              <Check className="size-3.5" /> {successMsg}
            </span>
          )}
          {errorMsg && editingIndex === null && (
            <span className="rounded-full bg-red-100 px-3.5 py-1.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </span>
          )}
          {user && (
            <button
              type="button"
              onClick={openAddModal}
              data-testid="gallery-add-photo"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-pink-dark"
            >
              <Plus className="size-4" /> Aggiungi foto
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, i) => (
          <div
            key={`${photo.src}-${i}`}
            className="group relative flex flex-col overflow-hidden rounded-xl bg-white text-left shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
          >
            {user && (
              <button
                type="button"
                onClick={() => openEditModal(i)}
                data-testid={`gallery-edit-photo-${i}`}
                className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-brand-blue-deep/90 px-3 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-sm transition-colors hover:bg-brand-pink"
              >
                <Pencil className="size-3.5" /> Modifica
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelected(photo)}
              className="flex flex-1 flex-col text-left"
            >
              <img
                src={resolveAssetUrl(photo.src)}
                alt={photo.alt || photo.caption || ""}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {photo.caption && (
                <div className="p-4 text-sm font-semibold text-brand-blue-deep">
                  {photo.caption}
                </div>
              )}
            </button>
          </div>
        ))}
      </div>

      {user && editingIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-blue-deep/75 p-4 pb-24"
          onClick={() => setEditingIndex(null)}
        >
          <form
            onSubmit={handleSaveItem}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-lg font-bold text-brand-blue-deep">
                {editingIndex === -1 ? "Aggiungi nuova foto" : "Modifica foto"}
              </h2>
              <button
                type="button"
                onClick={() => setEditingIndex(null)}
                aria-label="Chiudi"
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              {draft.src && (
                <img
                  src={resolveAssetUrl(draft.src)}
                  alt="Anteprima"
                  className="max-h-36 w-full rounded-lg border border-slate-200 object-cover"
                />
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-brand-blue-deep/80">
                  Carica foto dal dispositivo
                </label>
                <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-blue-deep/20 px-3.5 py-1.5 text-xs font-semibold text-brand-blue-deep transition-colors hover:bg-slate-50">
                  <Upload className="size-3.5" />
                  {uploading ? "Caricamento..." : "Scegli file immagine"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-brand-blue-deep/80">
                  URL immagine
                </label>
                <input
                  type="text"
                  value={draft.src}
                  onChange={(e) => setDraft((prev) => ({ ...prev, src: e.target.value }))}
                  placeholder="/api/files/... oppure https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-brand-pink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-brand-blue-deep/80">
                  Didascalia della foto
                </label>
                <input
                  type="text"
                  value={draft.caption}
                  onChange={(e) => setDraft((prev) => ({ ...prev, caption: e.target.value }))}
                  placeholder="Scrivi la didascalia..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-brand-pink"
                />
              </div>

              {errorMsg && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              {editingIndex >= 0 ? (
                <button
                  type="button"
                  onClick={handleDeleteItem}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="size-3.5" /> Elimina
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingIndex(null)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-full bg-brand-pink px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-50"
                >
                  {saving ? "Salvataggio..." : "Salva"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {selected !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.caption || "Foto"}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-brand-blue-deep/90 p-6"
          onClick={() => setSelected(null)}
        >
          <button
            type="button"
            aria-label="Chiudi immagine"
            className="absolute right-5 top-5 rounded-full bg-white p-2 text-brand-blue-deep"
            onClick={() => setSelected(null)}
          >
            <X className="size-5" />
          </button>
          <img
            src={resolveAssetUrl(selected.src)}
            alt={selected.alt || selected.caption || ""}
            className="max-h-[80vh] rounded-lg object-contain"
          />
          {selected.caption && (
            <p className="font-display text-xl text-white">{selected.caption}</p>
          )}
        </div>
      )}
    </main>
  );
}
