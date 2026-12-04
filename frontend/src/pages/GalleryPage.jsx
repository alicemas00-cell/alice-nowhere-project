import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { photos as defaultPhotos } from "../lib/site-content";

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
  const [photos, setPhotos] = useState(defaultPhotos);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    const url = API_BASE ? `${API_BASE}/api/settings` : "/api/settings";
    fetch(url, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.gallery_photos) && data.gallery_photos.length > 0) {
          setPhotos(data.gallery_photos);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-5 py-28">
      <h1 className="text-4xl md:text-5xl">Galleria</h1>
      <p className="mt-3 max-w-2xl text-brand-blue-deep/75">
        Tutti gli scatti e i momenti raccolti lungo il viaggio.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, i) => (
          <button
            key={`${photo.src}-${i}`}
            type="button"
            onClick={() => setSelected(photo)}
            className="group overflow-hidden rounded-lg bg-white text-left shadow-sm transition hover:shadow-md"
          >
            <img
              src={resolveAssetUrl(photo.src)}
              alt={photo.alt || photo.caption || ""}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {photo.caption && (
              <div className="p-4 font-semibold text-brand-blue-deep">
                {photo.caption}
              </div>
            )}
          </button>
        ))}
      </div>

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
