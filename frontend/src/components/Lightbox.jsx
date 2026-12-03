import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export const Lightbox = ({ images, index, onIndex, onClose }) => {
  const touchX = useRef(null);
  const n = images.length;
  const go = (d) => onIndex((index + d + n) % n);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % n);
      if (e.key === "ArrowLeft") onIndex((index - 1 + n) % n);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, n, onIndex, onClose]);

  const img = images[index];
  if (!img) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Foto a schermo intero" data-testid="gallery-lightbox" data-lenis-prevent
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-brand-blue-deep/95 p-4 backdrop-blur-sm sm:p-10"
      onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}>
      <button type="button" aria-label="Chiudi" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white p-2 text-brand-blue-deep transition-colors hover:bg-brand-pink hover:text-white" data-testid="lightbox-close-button">
        <X className="size-5" />
      </button>
      <img key={img.src} src={img.src} alt={img.caption} onClick={(e) => e.stopPropagation()} className="max-h-[78vh] max-w-full rounded-lg object-contain shadow-2xl" data-testid="lightbox-image" />
      <div className="mt-4 flex max-w-2xl flex-col items-center gap-1 text-center" onClick={(e) => e.stopPropagation()}>
        {img.caption && <p className="text-2xl leading-tight text-brand-pink-soft" style={{ fontFamily: "Caveat, cursive" }} data-testid="lightbox-caption">{img.caption}</p>}
        <p className="text-sm text-white/70" data-testid="lightbox-counter">{index + 1} / {n}</p>
      </div>
      {n > 1 && (
        <>
          <button type="button" aria-label="Foto precedente" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/95 p-3 text-brand-blue-deep transition-colors hover:bg-brand-pink hover:text-white sm:block" data-testid="lightbox-prev">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Foto successiva" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/95 p-3 text-brand-blue-deep transition-colors hover:bg-brand-pink hover:text-white sm:block" data-testid="lightbox-next">
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </div>
  );
};
