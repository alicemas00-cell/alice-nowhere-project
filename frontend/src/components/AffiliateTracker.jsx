import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const sourceOf = (a) => {
  if (a.closest(".product-card")) return "prodotti";
  if (a.closest("[data-pack-item]")) return "zaino";
  return "articolo";
};

const labelOf = (a) =>
  a.getAttribute("data-label") || a.closest(".product-card")?.querySelector("h4")?.textContent || a.textContent?.trim() || "";

export const AffiliateTracker = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    if (user) return undefined;
    const onClick = (e) => {
      const a = e.target.closest?.('a[rel~="sponsored"]');
      if (!a?.href) return;
      const body = JSON.stringify({ url: a.href, label: labelOf(a).slice(0, 200), page: pathname, source: sourceOf(a) });
      fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clicks`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body }).catch(() => {});
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [user, pathname]);

  return null;
};
