import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { LogOut, PenLine } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatApiError } from "@/lib/api";

const inputCls = "w-full rounded-full border border-brand-blue-deep/15 bg-white px-5 py-3 outline-none focus:ring-2 focus:ring-brand-pink/40";
const btnCls = "inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-pink px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60";

const LoginForm = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      navigate("/scrivi/paesi");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" data-testid="login-form">
      <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} data-testid="login-email-input" />
      <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} data-testid="login-password-input" />
      {error && <p className="text-sm font-semibold text-red-600" data-testid="login-error">{error}</p>}
      <button type="submit" disabled={busy} className={btnCls} data-testid="login-submit-button">{busy ? "Accesso…" : "Entra"}</button>
    </form>
  );
};

const ChangePassword = () => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/change-password", { current_password: current, new_password: next });
      toast.success("Password aggiornata");
      setCurrent("");
      setNext("");
    } catch (err) {
      toast.error(formatApiError(err));
    }
  };
  return (
    <form onSubmit={submit} className="mt-10 space-y-3 border-t border-brand-blue-deep/10 pt-8" data-testid="change-password-form">
      <p className="font-semibold">Cambia password</p>
      <input type="password" required placeholder="Password attuale" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} data-testid="current-password-input" />
      <input type="password" required minLength={8} placeholder="Nuova password (min. 8 caratteri)" value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} data-testid="new-password-input" />
      <button type="submit" className={btnCls.replace("bg-brand-pink", "bg-brand-blue").replace("hover:bg-brand-pink-dark", "hover:bg-brand-blue-deep")} data-testid="change-password-submit">Aggiorna password</button>
    </form>
  );
};

export default function LoginPage() {
  const { user, logout } = useAuth();
  return (
    <section className="mx-auto max-w-md px-5 pb-24 pt-36">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Area autrice</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">{user ? `Ciao, ${user.name || "Alice"}` : "Accedi"}</h1>
      <div className="mt-8">
        {user === null && <p>Caricamento…</p>}
        {user === false && <LoginForm />}
        {user && (
          <>
            <p className="text-brand-blue-deep/75">Sei dentro come <strong>{user.email}</strong>.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/scrivi/nuovo" className={btnCls} data-testid="login-new-article">
                <PenLine className="size-4" /> Nuovo articolo
              </Link>
              <button type="button" onClick={logout} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand-blue-deep/20 px-6 py-3 font-semibold" data-testid="login-logout-button">
                <LogOut className="size-4" /> Esci
              </button>
            </div>
            <ChangePassword />
          </>
        )}
      </div>
    </section>
  );
}
