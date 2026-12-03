import { NodeViewWrapper } from "@tiptap/react";
import { Plus, X } from "lucide-react";
import { PhotoPicker } from "@/components/PhotoPicker";

const fieldCls = "w-full rounded-md border border-brand-blue-deep/15 bg-white px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-brand-pink/40";
const empty = () => ({ photo: "", name: "", desc: "", url: "" });

export const ProductBoxView = ({ node, updateAttributes, selected }) => {
  const products = Array.isArray(node.attrs.products) ? node.attrs.products : [];
  const set = (i, patch) => updateAttributes({ products: products.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const stop = (e) => e.stopPropagation();
  return (
    <NodeViewWrapper className={`rounded-2xl border-2 bg-brand-pink-soft/30 p-3 ${selected ? "border-brand-pink" : "border-dashed border-brand-pink/40"}`} data-testid="editor-product-box">
      <div contentEditable={false}>
        <p className="mb-2 text-sm font-bold uppercase tracking-[0.15em] text-brand-pink-dark">Prodotti consigliati</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {products.map((p, i) => (
            <div key={i} className="relative flex gap-2 rounded-xl bg-white p-2" data-testid={`product-edit-${i}`}>
              <PhotoPicker url={p.photo} onChange={(photo) => set(i, { photo })} testId={`product-photo-${i}`} className="size-20" />
              <div className="flex-1 space-y-1">
                <input value={p.name} onKeyDown={stop} onChange={(e) => set(i, { name: e.target.value })} placeholder="Nome prodotto" className={fieldCls} data-testid={`product-name-${i}`} />
                <input value={p.desc} onKeyDown={stop} onChange={(e) => set(i, { desc: e.target.value })} placeholder="Una riga di descrizione" className={fieldCls} data-testid={`product-desc-${i}`} />
                <input value={p.url} onKeyDown={stop} onChange={(e) => set(i, { url: e.target.value })} placeholder="Link affiliato https://…" className={fieldCls} data-testid={`product-url-${i}`} />
              </div>
              <button type="button" aria-label="Togli prodotto" onClick={() => updateAttributes({ products: products.filter((_, j) => j !== i) })} className="absolute -right-2 -top-2 rounded-full bg-white p-1 shadow" data-testid={`product-remove-${i}`}><X className="size-3" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => updateAttributes({ products: [...products, empty()] })} className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-pink px-3 py-1.5 text-sm font-semibold text-white" data-testid="product-add">
          <Plus className="size-4" /> Aggiungi prodotto
        </button>
      </div>
    </NodeViewWrapper>
  );
};
