import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const VISITOR_KEY = "anhp_vid";
const CONSENT_KEY = "anhp_cookie_consent";

const hasAnalyticsConsent = () => {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return false;
    if (raw === "granted" || raw === "all") return true;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.analytics);
  } catch {
    return false;
  }
};

const getVisitorId = (allowed) => {
  try {
    if (!allowed) {
      localStorage.removeItem(VISITOR_KEY);
      return "";
    }
    let vid = localStorage.getItem(VISITOR_KEY);
    if (!vid) {
      vid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return "";
  }
};

export const PageViewTracker = () => {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    if (loading || user) return undefined;
    const baseUrl = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/+$/, "");
    const allowed = hasAnalyticsConsent();
    const visitorId = getVisitorId(allowed);

    const payload = { path: pathname || "/" };
    if (allowed && visitorId) {
      payload.visitor_id = visitorId;
    }

    fetch(`${baseUrl}/api/views`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, [pathname, user, loading]);

  return null;
};
