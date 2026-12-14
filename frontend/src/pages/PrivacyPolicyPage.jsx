import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { openCookieBanner } from "@/components/CookieBanner";

export default function PrivacyPolicyPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-32" data-testid="privacy-policy-page">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-brand-pink hover:underline"
      >
        <ArrowLeft className="size-4" /> Torna alla Home
      </Link>

      <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-brand-pink">
        Informazioni Legali
      </p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Privacy &amp; Cookie Policy</h1>
      <p className="mt-3 text-sm text-brand-blue-deep/60">
        Ultimo aggiornamento: Dicembre 2026 · Sito: alicenowhereproject.com
      </p>

      <div className="mt-10 space-y-8 text-base leading-relaxed text-brand-blue-deep/85">
        <div>
          <h2 className="text-xl font-bold text-brand-blue-deep">1. Titolare del trattamento</h2>
          <p className="mt-2">
            Il blog editoriale <strong>Alice NowHere Project</strong> è gestito da{" "}
            <strong>Alice Mascherpa</strong>. Per qualsiasi richiesta relativa alla privacy o all&apos;esercizio
            dei diritti previsti dal Regolamento (UE) 2016/679 (GDPR) puoi scrivere a:{" "}
            <a
              href="mailto:alicenowhere195@gmail.com"
              className="font-semibold text-brand-pink underline"
            >
              alicenowhere195@gmail.com
            </a>
            .
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-brand-blue-deep">2. Dati raccolti e finalità</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>Commenti agli articoli:</strong> quando lasci un commento, vengono trattati i dati
              inseriti nel modulo (come nome/pseudonimo, eventuale email e testo del commento) per pubblicare
              e moderare la discussione. Non inserire dati sensibili o riservati nei commenti pubblici.
            </li>
            <li>
              <strong>Statistiche di visite e click:</strong> il sito raccoglie dati di navigazione relativi alle
              pagine visitate e ai click interni/esterni per migliorare i contenuti. Se non hai prestato il
              consenso alle statistiche, non viene salvato un ID visitatore persistente nel browser.
            </li>
            <li>
              <strong>Contenuti multimediali esterni (YouTube):</strong> alcuni articoli possono includere
              video incorporati da YouTube. Per tutelare la tua privacy, il caricamento diretto del player
              avviene solo dopo il tuo consenso (tramite banner o pulsante dedicato sul singolo video).
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-brand-blue-deep">3. Link affiliati (GetYourGuide e partner)</h2>
          <p className="mt-2">
            Alcuni articoli contengono link affiliati (ad esempio verso GetYourGuide). Il semplice link testuale
            sulle pagine del blog non imposta cookie di profilazione sul tuo dispositivo: eventuali cookie o
            strumenti di tracciamento vengono gestiti direttamente dal sito di destinazione solo se clicchi sul
            link e accedi al servizio esterno. Se prenoti un&apos;attività tramite quei link, il progetto può
            ricevere una commissione senza alcun costo aggiuntivo per te.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-brand-blue-deep">4. Gestione dei cookie e preferenze</h2>
          <p className="mt-2">
            Puoi modificare o revocare in qualsiasi momento le tue preferenze su statistiche e contenuti esterni
            cliccando sul pulsante qui sotto oppure sul link <strong>Preferenze cookie</strong> presente nel
            footer.
          </p>
          <button
            type="button"
            onClick={openCookieBanner}
            className="mt-4 rounded-full bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-pink-dark"
          >
            Apri preferenze cookie
          </button>
        </div>

        <div>
          <h2 className="text-xl font-bold text-brand-blue-deep">5. Diritti dell&apos;interessato</h2>
          <p className="mt-2">
            Ai sensi degli artt. 15–22 del GDPR hai il diritto di chiedere l&apos;accesso ai tuoi dati, la
            rettifica o la cancellazione, la limitazione del trattamento, di opporti al trattamento e di
            presentare reclamo al Garante per la protezione dei dati personali (
            <a
              href="https://www.garanteprivacy.it"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-pink underline"
            >
              garanteprivacy.it
            </a>
            ).
          </p>
        </div>
      </div>
    </section>
  );
}
