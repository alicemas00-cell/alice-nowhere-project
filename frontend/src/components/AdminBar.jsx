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
        className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-blue-deep p-1.5 text-sm text-white shadow-2xl"
        data-testid="admin-bar"
      >
        <span className="hidden px-3 font-semibold text-brand-pink-soft sm:inline">Modalità autrice</span>
        <Link
          to="/scrivi/nuovo"
          className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-4 py-2 font-semibold transition-colors hover:bg-brand-pink-dark"
          data-testid="admin-bar-new-article"
        >
          <PenLine className="size-4" /> Scrivi
        </Link>
        <Link
          to="/scrivi/paesi"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold transition-colors hover:bg-white/10"
          data-testid="admin-bar-countries"
        >
          <Globe className="size-4" /> Paesi
        </Link>
        <Link
          to="/about"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold transition-colors hover:bg-white/10"
          data-testid="admin-bar-about"
        >
          About
        </Link>
        <button
          type="button"
          onClick={() => setOpenGallery((prev) => !prev)}
          aria-expanded={openGallery}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold transition-colors ${
            openGallery ? "bg-brand-pink text-white" : "hover:bg-white/10"
          }`}
          data-testid="admin-bar-home-gallery"
        >
          <Images className="size-4" /> Galleria Home
        </button>
        <Link
          to="/scrivi/statistiche"
          aria-label="Clic affiliati"
          title="Clic affiliati"
          className="rounded-full p-2 transition-colors hover:bg-white/10"
          data-testid="admin-bar-stats"
        >
          <BarChart3 className="size-4" />
        </Link>
        <Link
          to="/accesso"
          className="rounded-full px-3 py-2 font-semibold transition-colors hover:bg-white/10"
          data-testid="admin-bar-account"
        >
          Account
        </Link>
        <button
          type="button"
          onClick={logout}
          aria-label="Esci"
          className="rounded-full p-2 transition-colors hover:bg-white/10"
          data-testid="admin-bar-logout"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </>
  );
};
