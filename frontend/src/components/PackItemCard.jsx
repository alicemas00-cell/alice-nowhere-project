import { motion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";

export const PackItemCard = ({ item, i, checked, onToggle, onPhoto, testId }) => (
  <motion.li initial={{ opacity: 0.3, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.6, delay: (i % 6) * 0.05 }}
    className={`group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition-shadow hover:shadow-lg ${checked ? "ring-brand-pink" : "ring-brand-blue-deep/5"}`} data-testid={testId}>
    {item.photo_url ? (
      <button type="button" onClick={onPhoto} className="block w-full cursor-zoom-in" aria-label={`Ingrandisci ${item.name}`} data-testid={`${testId}-photo`}>
        <img src={item.photo_url} alt={item.name} loading="lazy" className={`aspect-square w-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-[1.03] ${checked ? "opacity-70" : ""}`} />
      </button>
    ) : (
      <div className="grid aspect-square w-full place-items-center bg-brand-pink-soft/50 font-display text-6xl text-brand-pink">{(item.name || "?").charAt(0)}</div>
    )}
    <div className="flex flex-1 items-start gap-3 p-4">
      <button type="button" role="checkbox" aria-checked={checked} aria-label={`Spunta ${item.name}`} onClick={onToggle} data-testid={`${testId}-check`}
        className={`mt-1 grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors ${checked ? "border-brand-pink bg-brand-pink text-white" : "border-brand-blue-deep/25 hover:border-brand-pink"}`}>
        {checked && <Check className="size-4" strokeWidth={3} />}
      </button>
      <div className="min-w-0 flex-1">
        <h3 className={`text-2xl leading-tight ${checked ? "text-brand-blue-deep/60 line-through decoration-brand-pink decoration-2" : ""}`}>{item.name}</h3>
        {item.note && <p className="mt-1 text-xl leading-snug text-brand-pink-dark" style={{ fontFamily: "Caveat, cursive" }}>{item.note}</p>}
        {item.affiliate_url && (
          <a href={item.affiliate_url} target="_blank" rel="sponsored nofollow noopener" data-testid={`${testId}-buy`} data-label={item.name} data-pack-item="true"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-pink px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-pink-dark">
            <ShoppingBag className="size-3.5" /> Dove comprarlo
          </a>
        )}
      </div>
    </div>
  </motion.li>
);
