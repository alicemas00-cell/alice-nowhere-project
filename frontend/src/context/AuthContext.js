import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "@/lib/api";

export const AUTH_TOKEN_KEY = "alice_access_token";

const AuthContext = createContext({ user: false });

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get("/auth/me")
      .then((r) => { if (alive) setUser(r.data); })
      .catch(async () => {
        try {
          const refreshRes = await api.post("/auth/refresh");
          if (refreshRes?.data?.access_token) {
            localStorage.setItem(AUTH_TOKEN_KEY, refreshRes.data.access_token);
          }
          const r = await api.get("/auth/me");
          if (alive) setUser(r.data);
        } catch (e) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          if (alive) setUser(false);
        }
      });
    return () => { alive = false; };
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    if (data?.access_token) {
      localStorage.setItem(AUTH_TOKEN_KEY, data.access_token);
    }
    setUser(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(false);
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

export const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (user === null) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;
  if (!user) return <Navigate to="/accesso" replace />;
  return children;
};
