import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const VISITOR_KEY = "anhp_vid";

const getVisitorId = () => {
  try {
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
    const body = JSON.stringify({
      path: pathname || "/",
      visitor_id: getVisitorId(),
    });
    fetch(`${baseUrl}/api/views`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body,
    }).catch(() => {});
  }, [pathname, user, loading]);

  return null;
};
