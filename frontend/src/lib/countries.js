import { useCallback, useEffect, useState } from "react";
import isoCountries from "i18n-iso-countries";
import it from "i18n-iso-countries/langs/it.json";
import { feature } from "topojson-client";
import { api } from "./api";

isoCountries.registerLocale(it);

let worldPromise = null;
export const loadWorld = () => {
  worldPromise = worldPromise || fetch("/data/countries-50m.json")
    .then((r) => r.json())
    .then((t) => feature(t, t.objects.countries).features)
    .catch(() => { worldPromise = null; return []; });
  return worldPromise;
};

export const mapIdOf = (f) => String(f.id ?? f.properties?.name ?? "");
export const italianName = (f) => {
  const a2 = f.id ? isoCountries.numericToAlpha2(f.id) : null;
  return (a2 && isoCountries.getName(a2, "it")) || f.properties?.name || "";
};

export const useCountries = (user) => {
  const [countries, setCountries] = useState(null);
  const reload = useCallback(() => api.get("/countries")
    .then((r) => setCountries(Array.isArray(r.data) ? r.data : []))
    .catch(() => setCountries([])), []);
  useEffect(() => { reload(); }, [reload, user]);
  return [countries, reload];
};

export const useAffiliateNotice = () => {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let alive = true;
    api.get("/settings").then((r) => { if (alive) setNotice(r.data?.affiliate_notice || ""); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  return notice;
};

export const hasAffiliate = (html) => /affiliate-link|data-products/.test(html || "");
