import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { heroImage, journalImage, photos as defaultPhotos } from "../lib/site-content";

const RAW_API_BASE =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) ||
  "https://alice-nowhere-project.onrender.com";

const API_BASE = String(RAW_API_BASE).replace(/\/+$/, "");

function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/api/") && API_BASE) return `${API_BASE}${url}`;
  return url;
}

const ease = [0.22, 1, 0.36, 1];
const reveal = { initial: { opacity: 0.3, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { duration: 0.8, ease } };

const Eyebrow = ({ children, tone = "pink" }) => (
  <p className={`text-xs font-bold uppercase tracking-[0.2em] ${tone === "pink" ? "text-brand-pink" : "text-brand-blue"}`}>{children}</p>
);

const MaskLine = ({ children, delay }) => (
  <span className="block overflow-hidden pb-2">
    <motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay, ease }}>{children}</motion.span>
  </span>
);

const Hero = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18]);
  return (
    <section ref={ref} className="grain relative isolate flex min-h-[92vh] items-end overflow-hidden" data-testid="hero">
      <motion.img src={resolveAssetUrl(heroImage)} alt="" style={{ y, scale }} className="absolute inset-0 -z-20 size-full object-cover" />
      <div className="hero-overlay absolute inset-0 -z-10" />
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 text-white">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-xs font-bold uppercase tracking-[0.25em] text-brand-pink-soft">Un viaggio dalla A alla Z</motion.p>
        <h1 className="mt-4 max-w-4xl text-5xl leading-[1.02] sm:text-6xl lg:text-8xl">
          <MaskLine delay={0.25}>Esplorare il mondo</MaskLine>
          <MaskLine delay={0.4}><em className="text-brand-pink-soft">dalla A alla Z</em></MaskLine>
        </h1>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6 }}>
          <Link to="/mappa" data-testid="hero-map-cta" className="group mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand-blue-deep transition-colors hover:bg-brand-pink hover:text-white">
            Esplora la mappa <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

const Marquee = () => {
  const phrase = "Non viaggio per scappare da chi sono, ma per togliermi di dosso tutto ciò che non mi appartiene e vedere cosa resta quando sono davvero libera.";
  const row = [phrase, phrase];
  return (
    <div className="overflow-hidden border-y border-brand-blue-deep/10 bg-paper py-5" aria-hidden="true">
      <div data-testid="home-marquee" className="marquee-track flex w-max gap-10 whitespace-nowrap font-display text-3xl italic text-brand-blue-deep/70 md:text-4xl">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center gap-10">{w}<span className="text-brand-pink">✦</span></span>
        ))}
      </div>
    </div>
  );
};

const Project = () => (
  <section className="mx-auto max-w-6xl px-5 py-24">
    <motion.div {...reveal}>
      <Eyebrow tone="blue">La storia dietro il viaggio</Eyebrow>
      <h2 className="mt-3 text-4xl md:text-5xl">Il progetto</h2>
    </motion.div>
    <motion.div {...reveal} className="mt-10 grid gap-10 text-lg leading-relaxed text-brand-blue-deep/85 md:grid-cols-2">
      <div className="space-y-5">
        <p><strong>Alice NowHere Project</strong> è un giro del mondo in solitaria dalla A alla Z, lontano dalle rotte patinate, nato con l'idea semplice e un po' testarda di guardare cosa c'è fuori prima di decidere chi siamo dentro.</p>
        <p className="border-l-4 border-brand-pink pl-4"><strong>Nowhere</strong> è il bisogno di andare altrove senza troppi paracadute;</p>
        <p className="border-l-4 border-brand-blue pl-4"><strong>Now Here</strong> è la scelta di restare presenti anche quando il piano salta o l'altitudine toglie il fiato.</p>
      </div>
      <div className="space-y-5">
        <p>A renderlo diverso dai soliti racconti di viaggio è il rifiuto delle cartoline perfette e della retorica motivazionale da poster: qui non si parte per “ritrovarsi” al tramonto, ma per osservare cosa succede davvero tra silenzi, scomodità e incontri non programmati.</p>
        <p>Non voglio trasformare l'esperienza in un set cinematografico. Niente pose eroiche, niente lezioni di vita: solo un modo diretto, lucido e un po' disincantato di abitare il qui e ora, ovunque capiti.</p>
      </div>
    </motion.div>
  </section>
);

const Journal = () => (
  <section className="bg-brand-blue-deep text-white">
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 md:grid-cols-2">
      <motion.div {...reveal}>
        <Eyebrow>Il diario del percorso</Eyebrow>
        <h2 className="mt-3 text-4xl md:text-5xl">Cronache di viaggio e aggiornamenti</h2>
        <p className="mt-6 text-lg leading-relaxed text-white/80">In questo diario virtuale racconto ogni tappa, dai preparativi alle scoperte sul campo. Non sempre troverai consigli pratici, ma la mia esperienza così com'è: autentica, vissuta a modo mio, senza imitare nessuno ma lasciandomi ispirare da ciò che incontro. Ogni lettera dell'alfabeto sarà una storia a sé, perché ogni viaggio è diverso dall'altro — <em className="font-semibold italic text-brand-pink" data-testid="journal-highlight">proprio come spero di tornare diversa io ad ogni rientro.</em></p>
      </motion.div>
      <motion.img {...reveal} whileHover={{ rotate: 0, scale: 1.02 }} src={resolveAssetUrl(journalImage)} alt="Macchina fotografica e foto su una mappa" loading="lazy" className="aspect-[4/3] w-full rotate-1 rounded-lg object-cover shadow-2xl ring-8 ring-white" />
    </div>
  </section>
);

const Gallery = ({ photos, onSelect }) => (
  <section id="galleria" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
    <motion.div {...reveal} className="max-w-2xl">
      <Eyebrow tone="blue">Istanti raccolti lungo la strada</Eyebrow>
      <h2 className="mt-3 text-4xl md:text-5xl">Scatti lungo il cammino</h2>
      <p className="mt-5 text-lg text-brand-blue-deep/70">Ogni confine attraversato e ogni incontro lasciano un ricordo indelebile. Guarda i volti, i paesaggi e i momenti che stanno dando forma a questa avventura alfabetica.</p>
    </motion.div>
    <div className="mt-12 grid gap-4 md:grid-cols-3 md:grid-rows-2">
      {photos.map((photo, i) => (
        <motion.button
          {...reveal}
          transition={{ ...reveal.transition, delay: i * 0.08 }}
          key={`${photo.src}-${i}`}
          type="button"
          data-testid={`gallery-photo-${i}`}
          onClick={() => onSelect(photo)}
          className={`group relative overflow-hidden rounded-lg text-left ${i === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
        >
          <img src={resolveAssetUrl(photo.src)} alt={photo.alt || photo.caption || ""} loading="lazy" className="aspect-[4/3] size-full object-cover transition-transform duration-700 group-hover:scale-105" />
         <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-brand-blue-deep/90 to-transparent p-4 font-semibold text-white">
            <Link
              to="/galleria"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 hover:underline"
            >
              {photo.caption} <ArrowRight className="size-4" />
            </Link>
          </span>
        </motion.button>
      ))}
    </div>
  </section>
);

const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || submitting) return;

    setSubmitting(true);
    setError("");
    try {
      const endpoint = API_BASE ? `${API_BASE}/api/newsletter/subscribe` : "/api/newsletter/subscribe";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: cleanEmail, honeypot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.detail || "Impossibile completare l'iscrizione. Riprova.");
        return;
      }
      setEmail("");
      setHoneypot("");
      setSubscribed(true);
    } catch {
      setError("Errore di rete durante l'iscrizione. Riprova.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-brand-pink-soft">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-20 md:grid-cols-2">
        <div>
          <Eyebrow tone="blue">Resta sul percorso</Eyebrow>
          <h2 className="mt-3 text-4xl">Una cartolina ogni tanto.</h2>
          <p className="mt-3 text-brand-blue-deep/70">Niente spam, solo nuove tappe, appunti sinceri e qualche idea per partire.</p>
        </div>
        {subscribed ? (
          <p role="status" data-testid="newsletter-success" className="rounded-lg bg-white p-5 font-semibold text-brand-blue">Grazie, ci sentiamo presto.</p>
        ) : (
          <div className="w-full">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubscribe}>
              <input
                type="text"
                name="website_hp"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />
              <label htmlFor="email" className="sr-only">La tua email</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="La tua email"
                data-testid="newsletter-email-input"
                className="min-w-0 flex-1 rounded-full border border-brand-blue-deep/15 bg-white px-5 py-3 outline-none focus:ring-2 focus:ring-brand-pink/40"
              />
              <button
                type="submit"
                disabled={submitting}
                data-testid="newsletter-submit-button"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-blue-deep disabled:opacity-50"
              >
                {submitting ? "Invio…" : "Iscriviti"} <ArrowRight className="size-4" />
              </button>
            </form>
            {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
          </div>
        )}
      </div>
    </section>
  );
};

export default function HomePage() {
  const [selected, setSelected] = useState(null);
  const [galleryPhotos, setGalleryPhotos] = useState(defaultPhotos);

  useEffect(() => {
    let active = true;
    const url = API_BASE ? `${API_BASE}/api/settings` : "/api/settings";
    fetch(url, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.gallery_photos) && data.gallery_photos.length > 0) {
          setGalleryPhotos(data.gallery_photos);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Hero />
      <Marquee />
      <Project />
      <Journal />
      <Gallery photos={galleryPhotos} onSelect={setSelected} />
      <Newsletter />
      {selected !== null && (
        <div role="dialog" aria-modal="true" aria-label={selected.caption} data-testid="photo-lightbox"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-brand-blue-deep/90 p-6" onClick={() => setSelected(null)}>
          <button type="button" aria-label="Chiudi immagine" data-testid="lightbox-close" className="absolute right-5 top-5 rounded-full bg-white p-2 text-brand-blue-deep">
            <X className="size-5" />
          </button>
          <img src={resolveAssetUrl(selected.src)} alt={selected.alt || selected.caption || ""} className="max-h-[80vh] rounded-lg object-contain" />
          <p className="font-display text-xl text-white">{selected.caption}</p>
        </div>
      )}
    </>
  );
}

