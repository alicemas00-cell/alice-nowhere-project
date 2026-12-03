import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, PenLine } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useCountries } from "@/lib/countries";
import { ArticleBody } from "@/components/ArticleBody";
import { Lightbox } from "@/components/Lightbox";

const CountryCard = ({ c, i }) => (
  <motion.div initial={{ opacity: 0.3, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7, delay: i * 0.07 }}>
    <Link to={`/${c.slug}/zaino`} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-brand-blue-deep shadow-sm" data-testid={`pack-country-${c.slug}`}>
      {c.cover_url && <img src={c.cover_url} alt={c.name} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />}
      <div className="hero-overlay absolute inset-0" />
      <span className="absolute left-4 top-2 font-display text-8xl leading-none text-white/90 drop-shadow">{c.letter}</span>
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink-soft">Cosa ho portato in</p>
        <h3 className="mt-1 text-3xl leading-tight">{c.name}</h3>
        <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold">Apri lo zaino <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
      </div>
    </Link>
  </motion.div>
);

export default function PackIndexPage() {
  const { user } = useAuth();
  const [countries] = useCountries(user);
  const [page, setPage] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const openLightbox = useCallback((images, index) => setLightbox({ images, index }), []);
  const visible = (countries || []).filter((c) => !c.hidden);

  useEffect(() => {
    let alive = true;
    api.get("/pages/cosa-porto-con-me").then((r) => { if (alive) setPage(r.data); }).catch(() => { if (alive) setPage({}); });
    return () => { alive = false; };
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-28 pt-32" data-testid="packing-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">Lo zaino</p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl" data-testid="packing-title">{page?.title || "Cosa porto con me"}</h1>
        </div>
        {user && (
          <Link to="/scrivi/pagina/cosa-porto-con-me" className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-3 font-semibold text-white hover:bg-brand-pink-dark" data-testid="packing-edit-button">
            <PenLine className="size-4" /> Modifica introduzione
          </Link>
        )}
      </div>
      {countries === null && <p className="mt-10 text-brand-blue-deep/60">Caricamento…</p>}
      {visible.length > 0 && (
        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4" data-testid="pack-countries">
          {visible.map((c, i) => <CountryCard key={c.slug} c={c} i={i} />)}
        </div>
      )}
      {page?.intro_html && <div className="mt-6 max-w-3xl"><ArticleBody html={page.intro_html} onOpen={openLightbox} testId="packing-intro" className="mt-8" /></div>}
      {lightbox && <Lightbox images={lightbox.images} index={lightbox.index} onIndex={(index) => setLightbox((l) => ({ ...l, index }))} onClose={() => setLightbox(null)} />}
    </section>
  );
}
