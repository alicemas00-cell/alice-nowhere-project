import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, PenLine } from "lucide-react";
import { api, formatDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Lightbox } from "@/components/Lightbox";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleComments } from "@/components/ArticleComments";
import { AffiliateNotice } from "@/components/AffiliateNotice";
import { hasAffiliate } from "@/lib/countries";

export default function ArticlePage() {
  const { slug, country: countrySlug } = useParams();
  const [countryName, setCountryName] = useState("");

  useEffect(() => {
    let alive = true;
    api.get(`/countries/${countrySlug}`).then((r) => { if (alive) setCountryName(r.data?.name || ""); }).catch(() => {});
    return () => { alive = false; };
  }, [countrySlug]);
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [missing, setMissing] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const openLightbox = useCallback((images, index) => setLightbox({ images, index }), []);

  useEffect(() => {
    let alive = true;
    setMissing(false);
    api.get(`/articles/${slug}`)
      .then((r) => { if (alive) setArticle(r.data); })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [slug, user]);

  if (missing) {
    return (
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-36" data-testid="article-missing">
        <h1 className="text-4xl">Articolo non trovato</h1>
        <Link to={`/${countrySlug}`} className="mt-6 inline-flex items-center gap-2 font-semibold text-brand-pink"><ArrowLeft className="size-4" /> Torna ai racconti</Link>
      </section>
    );
  }
  if (!article) return <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">Caricamento…</div>;

  return (
    <article className="pb-24 pt-16" data-testid="article-page">
      <div className="relative h-[60vh] min-h-[360px] overflow-hidden bg-brand-blue-deep">
        {article.cover_url && <img src={article.cover_url} alt="" className="size-full object-cover" />}
        <div className="hero-overlay absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-3xl px-5 pb-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-pink-soft">{countryName} · {formatDate(article.created_at)}{!article.published && " · Bozza"}</p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl" data-testid="article-title">{article.title}</h1>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-5 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/${countrySlug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-pink hover:underline" data-testid="article-back-link"><ArrowLeft className="size-4" /> {countryName}</Link>
          {user && (
            <Link to={`/scrivi/${article.id}`} className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-white hover:bg-brand-pink-dark" data-testid="article-edit-button">
              <PenLine className="size-4" /> Modifica
            </Link>
          )}
        </div>
        {article.excerpt && <p className="mt-8 text-xl leading-relaxed text-brand-blue-deep/75">{article.excerpt}</p>}
        {hasAffiliate(article.content_html) && <AffiliateNotice className="mt-8" />}
        <ArticleBody html={article.content_html || ""} onOpen={openLightbox} />
        {article.published && (article.slug || slug) && (
       <ArticleComments slug={article.slug || slug} />
        )}
      </div>
      {lightbox && (
        <Lightbox images={lightbox.images} index={lightbox.index}
          onIndex={(index) => setLightbox((l) => ({ ...l, index }))} onClose={() => setLightbox(null)} />
      )}
    </article>
  );
}
