import { motion } from "framer-motion";
import { MousePointerClick } from "lucide-react";
import { WorldMap } from "../components/WorldMap";
import { useAuth } from "@/context/AuthContext";
import { useCountries } from "@/lib/countries";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function MapPage() {
  const { user } = useAuth();
  const [all] = useCountries(user);
  const countries = (all || []).filter((c) => !c.hidden);
  const letters = new Set(countries.map((c) => c.letter));
  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-28">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-blue">La mappa del viaggio</p>
      <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl">Dove sono passata</h1>
      <p className="mt-4 flex items-start gap-2 text-base text-brand-blue-deep/75 md:text-lg" data-testid="map-hint">
        <MousePointerClick className="mt-1 size-5 shrink-0 text-brand-pink" />
        <span>Le tappe completate sono in <span className="font-bold text-brand-pink">rosa</span>: clicca su un paese rosa per leggere i racconti.</span>
      </p>

      <motion.div
        initial={{ opacity: 0.4, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="mt-10 rounded-2xl border border-brand-blue-deep/10 bg-white p-3 shadow-sm sm:p-6"
      >
        <WorldMap countries={countries} />
      </motion.div>

      <div className="mt-8 flex flex-wrap gap-2" data-testid="alphabet-progress">
        {LETTERS.map((l) =>
          letters.has(l) ? (
            <span key={l} data-testid={`letter-${l}`} title={countries.filter((c) => c.letter === l).map((c) => c.name).join(", ")} className="grid size-10 place-items-center rounded-full bg-brand-pink font-bold text-white">{l}</span>
          ) : (
            <span key={l} className="grid size-10 place-items-center rounded-full border border-brand-blue-deep/15 text-brand-blue-deep/50">{l}</span>
          )
        )}
      </div>
    </section>
  );
}
