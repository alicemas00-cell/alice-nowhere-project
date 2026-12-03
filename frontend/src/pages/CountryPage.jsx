import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, PenLine } from "lucide-react";
import { api, formatDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const ArticleCard = ({ a, i, country }) => (
  <motion.div initial={{ opacity: 0.3, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7, delay: i * 0.06 }}>
    <Link to={`/${country}/${a.slug}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-brand-blue-deep/5 transition-shadow hover:shadow-xl" data-testid={`article-card-${a.slug}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-pink-soft">
        {a.cover_url && <img src={a.cover_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />}
        {!a.published && <span className="absolute left-3 top-3 rounded-full bg-brand-blue-deep px-3 py-1 text-xs font-bold text-white">Bozza</span>}
      </div>
      <div className="p-5">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand-pink">{formatDate(a.created_at)}</p>
        <h3 className="mt-2 text-2xl leading-tight">{a.title}</h3>
        {a.excerpt && <p className="mt-2 line-clamp-3 text-brand-blue-deep/70">{a.excerpt}</p>}
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue">Leggi <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
      </div>
    </Link>
  </motion.div>
);

export default function CountryPage() {
  const { country: slug } = useParams();
  const { user } = useAuth();
  const [country, setCountry] = useState(null);
  const [articles, setArticles] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    setMissing(false);
    api.get(`/countries/${slug}`).then((r) => { if (alive) setCountry(r.data); }).catch(() => { if (alive) setMissing(true); });
    api.get("/articles", { params: { country: slug } })
      .then((r) => { if (alive) setArticles(Array.isArray(r.data) ? r.data : []); })
      .catch(() => { if (alive) setArticles([]); });
    return () => { alive = false; };
  }, [slug, user]);

  if (missing) {
    return (
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-36" data-testid="country-missing">
        <h1 className="text-4xl">Pagina non trovata</h1>
        <Link to="/mappa" className="mt-6 inline-flex font-semibold text-brand-pink">Torna alla mappa</Link>
      </section>
    );
  }
  if (!country) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;

  return (
    <article className="pt-16" data-testid="country-page">
      <div className="relative h-[55vh] overflow-hidden bg-brand-blue-deep">
        {country.cover_url && <img src={country.cover_url} alt={country.name} className="size-full object-cover" />}
        <div className="hero-overlay absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-pink-soft">Lettera {country.letter}{country.tagline && ` · ${country.tagline}`}{country.hidden && " · Nascosto"}</p>
          <h1 className="mt-3 text-5xl sm:text-6xl lg:text-7xl" data-testid="country-title">{country.name}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-blue">Il diario della tappa</p>
            <h2 className="mt-2 text-4xl">Racconti da {country.name}</h2>
          </div>
          {user && (
            <Link to={`/scrivi/nuovo?paese=${slug}`} className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-3 font-semibold text-white hover:bg-brand-pink-dark" data-testid="country-new-article-button">
              <PenLine className="size-4" /> Nuovo articolo
            </Link>
          )}
        </div>
        {articles === null && <p className="mt-10 text-brand-blue-deep/60">Caricamento…</p>}
        {articles?.length === 0 && <p className="mt-10 rounded-2xl bg-brand-pink-soft/60 p-8 text-lg" data-testid="country-empty">I primi racconti da {country.name} arrivano presto.</p>}
        {articles?.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="country-articles">
            {articles.map((a, i) => <ArticleCard key={a.id} a={a} i={i} country={slug} />)}
          </div>
        )}
      </div>
    </article>
  );
}
