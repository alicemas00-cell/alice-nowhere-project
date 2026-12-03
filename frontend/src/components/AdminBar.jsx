import { Link } from "react-router-dom";
import { BarChart3, Globe, LogOut, PenLine } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const AdminBar = () => {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-blue-deep p-1.5 text-sm text-white shadow-2xl" data-testid="admin-bar">
      <span className="hidden px-3 font-semibold text-brand-pink-soft sm:inline">Modalità autrice</span>
      <Link to="/scrivi/nuovo" className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-4 py-2 font-semibold transition-colors hover:bg-brand-pink-dark" data-testid="admin-bar-new-article">
        <PenLine className="size-4" /> Scrivi
      </Link>
      <Link to="/scrivi/paesi" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold transition-colors hover:bg-white/10" data-testid="admin-bar-countries"><Globe className="size-4" /> Paesi</Link>
      <Link to="/scrivi/statistiche" aria-label="Clic affiliati" title="Clic affiliati" className="rounded-full p-2 transition-colors hover:bg-white/10" data-testid="admin-bar-stats"><BarChart3 className="size-4" /></Link>
      <Link to="/accesso" className="rounded-full px-3 py-2 font-semibold transition-colors hover:bg-white/10" data-testid="admin-bar-account">Account</Link>
      <button type="button" onClick={logout} aria-label="Esci" className="rounded-full p-2 transition-colors hover:bg-white/10" data-testid="admin-bar-logout">
        <LogOut className="size-4" />
      </button>
    </div>
  );
};
