import { useEffect, useState } from "react";
import { Check, CornerDownRight, ExternalLink, MessageSquare, Reply, Send, Trash2, X } from "lucide-react";
import { api, formatDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const STORAGE_KEY = "anhp_comment_profile";

export function ArticleComments({ slug }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [pendingComments, setPendingComments] = useState([]);
  const [loading, setLoading] = useState(true);

  const savedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  })();

  const [authorName, setAuthorName] = useState(savedProfile.authorName || "");
  const [email, setEmail] = useState(savedProfile.email || "");
  const [website, setWebsite] = useState(savedProfile.website || "");
  const [content, setContent] = useState("");
  const [notifyUpdates, setNotifyUpdates] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Stato per risposta rapida dell'autrice
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return undefined;
    let alive = true;
    setLoading(true);
    api
      .get(`/articles/${slug}/comments`)
      .then((res) => {
        if (alive) {
          setComments(Array.isArray(res.data) ? res.data : []);
        }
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
    if (!slug || !user) {
      setPendingComments([]);
      return undefined;
    }
    let alive = true;
    if (user.name) setAuthorName(user.name);
    api
      .get(`/articles/${slug}/comments/pending`)
      .then((res) => {
        if (alive) {
          setPendingComments(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        if (alive) setPendingComments([]);
      });
    return () => {
      alive = false;
    };
  }, [slug, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = (user?.name || authorName).trim();
    const cleanContent = content.trim();
    if (!cleanName || !cleanContent || submitting) return;

    if (!acceptTerms) {
      setError("Seleziona la casella per accettare l'informativa sul commento.");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const res = await api.post(`/articles/${slug}/comments`, {
        author_name: cleanName,
        email: email.trim() || null,
        website: website.trim(),
        content: cleanContent,
        notify_updates: notifyUpdates,
        accept_terms: acceptTerms,
        honeypot,
      });

      setContent("");
      setNotifyUpdates(false);

      if (!user) {
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              authorName: cleanName,
              email: email.trim(),
              website: website.trim(),
            })
          );
        } catch {}
      }

      if (res.data?.approved && res.data?.id) {
        setComments((prev) => [...prev, res.data]);
        setNotice("Commento pubblicato.");
      } else {
        setNotice(
          "Grazie! Il tuo commento è stato inviato ed è in attesa di approvazione prima della pubblicazione."
        );
        if (user && res.data?.id) {
          setPendingComments((prev) => [res.data, ...prev]);
        }
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Impossibile inviare il commento. Riprova.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAuthorReply = async (e, parentId) => {
    e.preventDefault();
    const cleanReply = replyText.trim();
    if (!user || !cleanReply || replySubmitting) return;

    setReplySubmitting(true);
    try {
      const res = await api.post(`/articles/${slug}/comments`, {
        author_name: (user.name || "Alice").trim(),
        email: null,
        website: "",
        content: cleanReply,
        parent_id: parentId,
        notify_updates: false,
        accept_terms: true,
        honeypot: "",
      });
      if (res.data?.id) {
        setComments((prev) => [...prev, res.data]);
      }
      setReplyText("");
      setReplyingToId(null);
    } catch (err) {
      alert(err.response?.data?.detail || "Errore durante l'invio della risposta.");
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleApprove = async (commentId, openReplyAfter = false) => {
    try {
      await api.patch(`/comments/${commentId}/approve`);
      const approvedItem = pendingComments.find((c) => c.id === commentId);
      setPendingComments((prev) => prev.filter((c) => c.id !== commentId));
      if (approvedItem) {
        setComments((prev) => [...prev, { ...approvedItem, approved: true }]);
        if (openReplyAfter) {
          setReplyingToId(commentId);
          setReplyText("");
        }
      }
    } catch {
      alert("Errore durante l'approvazione del commento.");
    }
  };

  const handleDelete = async (commentId, fromPending = false) => {
    if (!window.confirm("Vuoi eliminare questo commento?")) return;
    try {
      await api.delete(`/comments/${commentId}`);
      if (fromPending) {
        setPendingComments((prev) => prev.filter((c) => c.id !== commentId));
      } else {
        setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent_id !== commentId));
      }
      if (replyingToId === commentId) {
        setReplyingToId(null);
        setReplyText("");
      }
    } catch {
      alert("Errore durante l'eliminazione del commento.");
    }
  };

  const topLevelComments = comments.filter((c) => !c.parent_id);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parent_id) {
      acc[c.parent_id] = acc[c.parent_id] || [];
      acc[c.parent_id].push(c);
    }
    return acc;
  }, {});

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

      {user && pendingComments.length > 0 && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50/80 p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-900">
            In attesa di approvazione ({pendingComments.length})
          </h3>
          <ul className="mt-4 space-y-3">
            {pendingComments.map((c) => (
              <li
                key={c.id}
                className="rounded-xl border border-amber-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-brand-blue-deep">{c.author_name}</span>
                    {c.email && (
                      <span className="ml-2 text-xs text-brand-blue-deep/60">({c.email})</span>
                    )}
                    {c.notify_updates && (
                      <span className="ml-2 rounded-full bg-brand-pink-soft/50 px-2 py-0.5 text-[11px] font-semibold text-brand-blue-deep">
                        Vuole aggiornamenti
                      </span>
                    )}
                    <span className="ml-2 text-xs text-brand-blue-deep/50">
                      · {formatDate(c.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(c.id, false)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="size-3.5" /> Approva
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(c.id, true)}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-pink px-3 py-1 text-xs font-semibold text-white hover:bg-brand-pink-dark"
                    >
                      <Reply className="size-3.5" /> Approva e rispondi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id, true)}
                      className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="size-3.5" /> Elimina
                    </button>
                  </div>
                </div>
                {c.website && (
                  <p className="mt-1 text-xs text-brand-pink">Sito: {c.website}</p>
                )}
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-blue-deep/85">
                  {c.content}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-brand-blue-deep/60">Caricamento commenti…</p>
      ) : topLevelComments.length === 0 ? (
        <p className="mt-4 text-brand-blue-deep/70">
          Ancora nessun commento pubblicato. Lascia il primo pensiero qui sotto!
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {topLevelComments.map((c) => {
            const replies = repliesByParent[c.id] || [];
            const isReplying = replyingToId === c.id;

            return (
              <li key={c.id} className="space-y-3">
                <div
                  className={`rounded-2xl border p-5 ${
                    c.is_author
                      ? "border-brand-pink/40 bg-brand-pink-soft/35"
                      : "border-brand-blue-deep/10 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {c.website ? (
                        <a
                          href={c.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1 font-semibold text-brand-blue-deep hover:text-brand-pink hover:underline"
                        >
                          {c.author_name}
                          <ExternalLink className="size-3.5 text-brand-pink" />
                        </a>
                      ) : (
                        <span className="font-semibold text-brand-blue-deep">{c.author_name}</span>
                      )}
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
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (isReplying) {
                              setReplyingToId(null);
                              setReplyText("");
                            } else {
                              setReplyingToId(c.id);
                              setReplyText("");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-blue-deep/75 transition-colors hover:bg-brand-pink-soft/45 hover:text-brand-pink"
                        >
                          <Reply className="size-3.5" /> Rispondi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id, false)}
                          title="Elimina commento"
                          className="rounded-lg p-1.5 text-brand-blue-deep/45 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-2.5 whitespace-pre-line leading-relaxed text-brand-blue-deep/85">
                    {c.content}
                  </p>
                </div>

                {/* Risposte annidate */}
                {replies.length > 0 && (
                  <ul className="ml-5 space-y-2.5 border-l-2 border-brand-pink/35 pl-4 sm:ml-8">
                    {replies.map((r) => (
                      <li
                        key={r.id}
                        className="rounded-2xl border border-brand-pink/40 bg-brand-pink-soft/30 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <CornerDownRight className="size-3.5 text-brand-pink" />
                            <span className="font-semibold text-brand-blue-deep">{r.author_name}</span>
                            {r.is_author && (
                              <span className="rounded-full bg-brand-pink px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                                Autrice
                              </span>
                            )}
                            <span className="text-xs text-brand-blue-deep/55">
                              · {formatDate(r.created_at)}
                            </span>
                          </div>
                          {user && (
                            <button
                              type="button"
                              onClick={() => handleDelete(r.id, false)}
                              title="Elimina risposta"
                              className="rounded-lg p-1 text-brand-blue-deep/45 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-blue-deep/90">
                          {r.content}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Form risposta rapida dell'autrice */}
                {user && isReplying && (
                  <form
                    onSubmit={(e) => handleAuthorReply(e, c.id)}
                    className="ml-5 rounded-2xl border border-brand-pink/40 bg-white p-4 shadow-sm sm:ml-8"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-pink">
                        Rispondi a {c.author_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToId(null);
                          setReplyText("");
                        }}
                        className="rounded-lg p-1 text-brand-blue-deep/50 hover:bg-brand-blue-deep/5 hover:text-brand-blue-deep"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <textarea
                      required
                      rows={3}
                      maxLength={2000}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Scrivi la tua risposta come autrice..."
                      className="mt-2 w-full rounded-xl border border-brand-blue-deep/20 bg-paper px-3.5 py-2.5 text-sm focus:border-brand-pink focus:outline-none"
                    />
                    <div className="mt-2.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToId(null);
                          setReplyText("");
                        }}
                        className="rounded-full border border-brand-blue-deep/20 px-4 py-1.5 text-xs font-semibold text-brand-blue-deep/75 hover:border-brand-blue-deep/40"
                      >
                        Annulla
                      </button>
                      <button
                        type="submit"
                        disabled={replySubmitting}
                        className="inline-flex items-center gap-1.5 rounded-full bg-brand-pink px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-pink-dark disabled:opacity-50"
                      >
                        <Send className="size-3.5" />
                        {replySubmitting ? "Invio…" : "Pubblica risposta"}
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-3xl border border-brand-blue-deep/10 bg-white p-6"
      >
        <h3 className="font-display text-2xl">Lascia un commento</h3>
        <p className="mt-1 text-xs text-brand-blue-deep/60">
          L&apos;email non viene mai pubblicata. I commenti vengono rivisti prima di comparire online.
        </p>

        <input
          type="text"
          name="company_url"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
              Nome *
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

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
              Email <span className="font-normal normal-case text-brand-blue-deep/50">(facoltativa)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@esempio.it"
              className="mt-1.5 w-full rounded-xl border border-brand-blue-deep/20 bg-paper px-4 py-2.5 text-sm focus:border-brand-pink focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
            Sito web <span className="font-normal normal-case text-brand-blue-deep/50">(facoltativo)</span>
          </label>
          <input
            type="text"
            maxLength={200}
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://tuosito.it"
            className="mt-1.5 w-full rounded-xl border border-brand-blue-deep/20 bg-paper px-4 py-2.5 text-sm focus:border-brand-pink focus:outline-none"
          />
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-blue-deep/70">
            Commento *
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

        <div className="mt-4 space-y-2.5 text-sm text-brand-blue-deep/80">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-1 size-4 rounded border-brand-blue-deep/30 text-brand-pink focus:ring-brand-pink"
            />
            <span>
              Accetto che il mio commento e i dati inseriti vengano trattati per la gestione e moderazione del commento sul blog.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={notifyUpdates}
              onChange={(e) => setNotifyUpdates(e.target.checked)}
              className="mt-1 size-4 rounded border-brand-blue-deep/30 text-brand-pink focus:ring-brand-pink"
            />
            <span>
              Avvisami in caso di risposte o nuovi aggiornamenti legati a questo spazio (facoltativo).
            </span>
          </label>
        </div>

        {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
        {notice && (
          <p className="mt-3 rounded-xl bg-brand-pink-soft/35 px-4 py-2.5 text-sm font-medium text-brand-blue-deep">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-pink px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-50"
        >
          <Send className="size-4" />
          {submitting ? "Invio in corso…" : "Invia commento"}
        </button>
      </form>
    </section>
  );
}
