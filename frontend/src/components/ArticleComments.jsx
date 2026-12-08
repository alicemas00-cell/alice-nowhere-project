import { useEffect, useState } from "react";
import { MessageSquare, Send, Trash2 } from "lucide-react";
import { api, formatDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const AUTHOR_NAME_KEY = "anhp_comment_name";

export function ArticleComments({ slug }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState(() => {
    try {
      return localStorage.getItem(AUTHOR_NAME_KEY) || "";
    } catch {
      return "";
    }
  });
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return undefined;
    let alive = true;
    setLoading(true);
    api
      .get(`/articles/${slug}/comments`)
      .then((r) => {
        if (alive) setComments(Array.isArray(r.data) ? r.data : []);
      })
      .catch(() => {
        if (alive) setComments([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (user?.name) {
      setAuthorName(user.name);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = (user?.name || authorName).trim();
    const cleanContent = content.trim();
    if (!cleanName || !cleanContent || submitting) return;

    setSubmitting(true);
    setError("");
    try {
      const res = await api.post(`/articles/${slug}/comments`, {
        author_name: cleanName,
        content: cleanContent,
        website,
      });
      if (res.data?.id) {
        setComments((prev) => [...prev, res.data]);
      }
      setContent("");
      if (!user) {
        try {
          localStorage.setItem(AUTHOR_NAME_KEY, cleanName);
        } catch {}
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Impossibile inviare il commento. Riprova.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm("Vuoi eliminare questo commento?")) return;
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      alert("Errore durante l'eliminazione del commento.");
    }
  };

  return (
    <section
      className="mt-16 border-t border-brand-blue-deep/15 pt-12"
      data-testid="article-comments"
    >
      <div className="flex items-center gap-2.5">
        <MessageSquare className="size-5 text-brand-pink" />
        <h2 className="font-display text-3xl">
          Commenti {comments.length > 0 && `(${comments.length})`}
        </h2>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-brand-blue-deep/60">Caricamento commenti…</p>
      ) : comments.length === 0 ? (
        <p className="mt-4 text-brand-blue-deep/70">
          Ancora nessun commento. Lascia il primo pensiero qui sotto!
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {comments.map((c) => (
            <li
              key={c.id}
              className={`rounded-2xl border p-5 ${
                c.is_author
                  ? "border-brand-pink/40 bg-brand-pink-soft/35"
                  : "border-brand-blue-deep/10 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-brand-blue-deep">{c.author_name}</span>
                  {c.is_author && (
                    <span className="rounded-full bg-brand-pink px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                      Autrice
                    </span>
                  )}
                  <span className="text-xs text-brand-blue-deep/55">
                    · {formatDate(c.created_at)}
                  </span>
                </div>
                {user && (
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    title="Elimina commento"
                    className="rounded-lg p-1.5 text-brand-blue-deep/45 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <p className="mt-2.5 whitespace-pre-line leading-relaxed text-brand-blue-deep/85">
                {c.content}
              </p>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-3xl border border-brand-blue-deep/10 bg-white p-6"
      >
        <h3 className="font-display text-2xl">Lascia un commento</h3>

        {/* Campo honeypot invisibile anti-spam */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="mt-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
            Il tuo nome
          </label>
          <input
            type="text"
            required
            maxLength={80}
            value={user?.name || authorName}
            disabled={Boolean(user)}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Come ti chiami?"
            className="mt-1.5 w-full rounded-xl border border-brand-blue-deep/20 bg-paper px-4 py-2.5 text-sm focus:border-brand-pink focus:outline-none disabled:opacity-70"
          />
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
            Commento
          </label>
          <textarea
            required
            rows={4}
            maxLength={2000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Scrivi qui le tue impressioni o domande..."
            className="mt-1.5 w-full rounded-xl border border-brand-blue-deep/20 bg-paper px-4 py-3 text-sm focus:border-brand-pink focus:outline-none"
          />
        </div>

        {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-pink px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-50"
        >
          <Send className="size-4" />
          {submitting ? "Invio in corso…" : "Pubblica commento"}
        </button>
      </form>
    </section>
  );
}
