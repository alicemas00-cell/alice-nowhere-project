import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, PenLine } from "lucide-react";
import { api, formatDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Lightbox } from "@/components/Lightbox";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleComments } from "@/components/ArticleComments";
import { AffiliateNotice } from "@/components/AffiliateNotice";
import { hasAffiliate } from "@/lib/countries";

export default function AboutPage() {
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);
  const openLightbox = useCallback((images, index) => setLightbox({ images, index }), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get("/articles", { params: { country: "about" } })
      .then(async (r) => {
        if (!alive) return;
        const list = Array.isArray(r.data) ? r.data : r.data?.items || [];
        const chosen =
          list.find((item) => item.published) || (user ? list[0] : null) || null;
        if (!chosen) {
          setArticle(null);
          return;
        }
        try {
          const detailRes = chosen.slug
            ? await api.get(`/articles/${chosen.slug}`)
            : await api.get(`/articles/by-id/${chosen.id}`);
          if (alive) setArticle({ ...chosen, ...detailRes.data });
        } catch {
          if (alive) setArticle(chosen);
        }
      })
      .catch(() => {
        if (alive) setArticle(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-brand-blue-deep/60">
        Caricamento…
      </div>
    );
  }

  if (!article) {
    return (
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-36" data-testid="about-empty">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-pink">
          About · Manifesto
        </p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Il manifesto non è ancora stato pubblicato</h1>
        <p className="mt-4 text-lg text-brand-blue-deep/75">
          Quando sarai pronta, potrai scrivere e assegnare questo contenuto alla pagina About direttamente dall&apos;editor.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-semibold text-brand-pink hover:underline"
          >
            <ArrowLeft className="size-4" /> Torna alla Home
          </Link>
          {user && (
            <Link
              to="/scrivi/nuovo?destinazione=about"
              className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-pink-dark"
            >
              <PenLine className="size-4" /> Scrivi il post manifesto
            </Link>
          )}
        </div>
      </section>
    );
  }

  return (
    <article className="pb-24 pt-16" data-testid="about-page">
      <div className="relative h-[60vh] min-h-[360px] overflow-hidden bg-brand-blue-deep">
        {article.cover_url && (
          <img src={article.cover_url} alt="" className="size-full object-cover" />
        )}
        <div className="hero-overlay absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-3xl px-5 pb-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-pink-soft">
            About · {formatDate(article.created_at)}
            {!article.published && " · Bozza"}
          </p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl" data-testid="about-title">
            {article.title}
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-5 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-pink hover:underline"
            data-testid="about-back-link"
          >
            <ArrowLeft className="size-4" /> Home
          </Link>
          {user && (
            <Link
              to={`/scrivi/${article.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-white hover:bg-brand-pink-dark"
              data-testid="about-edit-button"
            >
              <PenLine className="size-4" /> Modifica
            </Link>
          )}
        </div>

        {article.excerpt && (
          <p className="mt-8 text-xl leading-relaxed text-brand-blue-deep/75">
            {article.excerpt}
          </p>
        )}
        {hasAffiliate(article.content_html) && <AffiliateNotice className="mt-8" />}
        <ArticleBody html={article.content_html || ""} onOpen={openLightbox} />
        {article.slug && <ArticleComments slug={article.slug} />}
      </div>

      {lightbox && (
        <Lightbox
          images={lightbox.images}
          index={lightbox.index}
          onIndex={(index) => setLightbox((l) => ({ ...l, index }))}
          onClose={() => setLightbox(null)}
        />
      )}
    </article>
  );
}
