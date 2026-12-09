import { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Globe, Images, LogOut, PenLine, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import HomeGalleryEditor from "@/components/HomeGalleryEditor";

export const AdminBar = () => {
  const { user, logout } = useAuth();
  const [openGallery, setOpenGallery] = useState(false);

  if (!user) return null;

  return (
    <>
      {openGallery && (
        <div
          className="fixed inset-x-0 bottom-20 z-50 mx-auto max-h-[75vh] max-w-4xl overflow-y-auto px-4"
          data-testid="admin-gallery-drawer"
        >
          <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-sm font-bold text-slate-900">Modifica galleria Home</span>
              <button
                type="button"
                onClick={() => setOpenGallery(false)}
                aria-label="Chiudi editor galleria"
                className="rounded-full p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="size-4" />
              </button>
            </div>
            <HomeGalleryEditor />
          </div>
        </div>
      )}

      <div
        className="fixed inset-x-3 bottom-4 z-50 mx-auto flex max-w-fit items-center justify-between gap-1 overflow-x-auto rounded-full bg-brand-blue-deep p-1.5 text-xs text-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:gap-1.5 sm:text-sm sm:-translate-x-1/2"
        data-testid="admin-bar"
      >
        <span className="hidden whitespace-nowrap px-3 font-semibold text-brand-pink-soft lg:inline">
          Modalità autrice
        </span>
        <Link
          to="/scrivi/nuovo"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-pink px-3 py-1.5 font-semibold whitespace-nowrap transition-colors hover:bg-brand-pink-dark sm:gap-2 sm:px-4 sm:py-2"
          data-testid="admin-bar-new-article"
        >
          <PenLine className="size-3.5 shrink-0 sm:size-4" /> Scrivi
        </Link>
        <Link
          to="/scrivi/paesi"
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors hover:bg-white/10 sm:gap-1.5 sm:px-3 sm:py-2"
          data-testid="admin-bar-countries"
        >
          <Globe className="size-3.5 shrink-0 sm:size-4" /> Paesi
        </Link>
        <Link
          to="/about"
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors hover:bg-white/10 sm:gap-1.5 sm:px-3 sm:py-2"
          data-testid="admin-bar-about"
        >
          About
        </Link>
        <button
          type="button"
          onClick={() => setOpenGallery((prev) => !prev)}
          aria-expanded={openGallery}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3 sm:py-2 ${
            openGallery ? "bg-brand-pink text-white" : "hover:bg-white/10"
          }`}
          data-testid="admin-bar-home-gallery"
        >
          <Images className="size-3.5 shrink-0 sm:size-4" />
          <span className="sm:hidden">Galleria</span>
          <span className="hidden sm:inline">Galleria Home</span>
        </button>
        <Link
          to="/scrivi/statistiche"
          aria-label="Clic affiliati"
          title="Clic affiliati"
          className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10 sm:p-2"
          data-testid="admin-bar-stats"
        >
          <BarChart3 className="size-3.5 sm:size-4" />
        </Link>
        <Link
          to="/accesso"
          className="shrink-0 rounded-full px-2.5 py-1.5 font-semibold whitespace-nowrap transition-colors hover:bg-white/10 sm:px-3 sm:py-2"
          data-testid="admin-bar-account"
        >
          Account
        </Link>
        <button
          type="button"
          onClick={logout}
          aria-label="Esci"
          className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-white/10 sm:p-2"
          data-testid="admin-bar-logout"
        >
          <LogOut className="size-3.5 sm:size-4" />
        </button>
      </div>
    </>
  );
};
