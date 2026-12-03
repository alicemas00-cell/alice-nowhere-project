import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { geoMercator, geoNaturalEarth1, geoPath } from "d3-geo";
import { loadWorld, mapIdOf } from "@/lib/countries";

const W = 960;
const H = 500;
const INSET = { x: 20, y: 300, w: 230, h: 180 };
const BALKANS = { type: "Feature", geometry: { type: "Polygon", coordinates: [[[16.5, 38.6], [16.5, 43.6], [23.5, 43.6], [23.5, 38.6], [16.5, 38.6]]] } };

const CountryLink = ({ d, centroid, name, onGo, testId, label = true }) => {
  const w = name.length * 7.2 + 22;
  return (
    <g className="albania-link" role="link" tabIndex={0} aria-label={`${name} — leggi i racconti`} data-testid={testId} onClick={onGo}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onGo(); } }}>
      {label && <circle cx={centroid[0]} cy={centroid[1]} r="7" fill="#ef4db4" className="albania-pulse" />}
      {label && <circle cx={centroid[0]} cy={centroid[1]} r="10" fill="transparent" />}
      <path d={d} className="country-albania" />
      {label && (
        <>
          <line x1={centroid[0]} y1={centroid[1]} x2={centroid[0] + 26} y2={centroid[1] - 34} stroke="#ef4db4" strokeWidth="1.2" />
          <g className="albania-label" transform={`translate(${centroid[0] + 26}, ${centroid[1] - 52})`}>
            <rect width={w} height="22" rx="11" fill="#ef4db4" style={{ transition: "fill .2s" }} />
            <text x={w / 2} y="15" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">{name}</text>
          </g>
        </>
      )}
    </g>
  );
};

export const WorldMap = ({ countries }) => {
  const navigate = useNavigate();
  const [features, setFeatures] = useState([]);

  useEffect(() => {
    let alive = true;
    loadWorld().then((f) => { if (alive) setFeatures(f); });
    return () => { alive = false; };
  }, []);

  const m = useMemo(() => {
    const world = geoPath(geoNaturalEarth1().fitSize([W, H], { type: "FeatureCollection", features }));
    const inset = geoPath(
      geoMercator()
        .fitExtent([[INSET.x, INSET.y + 26], [INSET.x + INSET.w, INSET.y + INSET.h]], BALKANS)
        .clipExtent([[INSET.x, INSET.y], [INSET.x + INSET.w, INSET.y + INSET.h]])
    );
    const byId = new Map((Array.isArray(countries) ? countries : []).map((c) => [c.map_id, c]));
    const visited = features.filter((f) => byId.has(mapIdOf(f))).map((f) => ({ f, c: byId.get(mapIdOf(f)) }));
    const others = features.filter((f) => !byId.has(mapIdOf(f)));
    return { world, inset, visited, others };
  }, [features, countries]);

  const albania = m.visited.find((v) => v.c.map_id === "008");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Mappa del mondo" data-testid="world-map">
      {m.others.map((f, i) => <path key={mapIdOf(f) || i} d={m.world(f)} className="country" />)}
      {m.visited.map(({ f, c }) => (
        <CountryLink key={c.slug} d={m.world(f)} centroid={m.world.centroid(f)} name={c.name} onGo={() => navigate(`/${c.slug}`)} testId={`map-country-${c.slug}`} />
      ))}
      {albania && (
        <g data-testid="map-balkans-inset">
          <rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} rx="10" fill="#f4f1fa" stroke="#ef4db4" strokeWidth="1.5" />
          {m.others.map((f, i) => { const d = m.inset(f); return d ? <path key={`i-${mapIdOf(f) || i}`} d={d} className="country" /> : null; })}
          {m.visited.map(({ f, c }) => {
            const d = m.inset(f);
            if (!d) return null;
            const [x, y] = m.inset.centroid(f);
            return (
              <g key={`i-${c.slug}`}>
                <CountryLink d={d} centroid={[x, y]} name={c.name} onGo={() => navigate(`/${c.slug}`)} testId={`inset-country-${c.slug}`} label={false} />
                {Number.isFinite(x) && x > INSET.x && x < INSET.x + INSET.w && (
                  <text x={x + 18} y={y + 4} fontSize="13" fontWeight="700" fill="#c42d8c" fontFamily="Bricolage Grotesque, sans-serif" pointerEvents="none">{c.name}</text>
                )}
              </g>
            );
          })}
          <text x={INSET.x + 12} y={INSET.y + 18} fontSize="11" fontWeight="700" fill="#101b45" letterSpacing="1.5" fontFamily="Bricolage Grotesque, sans-serif">BALCANI · ZOOM</text>
        </g>
      )}
    </svg>
  );
};
