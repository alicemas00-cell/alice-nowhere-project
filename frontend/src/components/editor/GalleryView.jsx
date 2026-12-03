import { useRef, useState } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { uploadFile } from "@/lib/api";
import { toGalleryItem } from "./extensions";

export const uploadMany = async (files) => {
  const id = toast.loading(`Caricamento foto 0/${files.length}…`);
  const urls = [];
  for (const [i, f] of files.entries()) {
    try {
      urls.push((await uploadFile(f)).url);
    } catch (e) {
      toast.error(`Non riuscito: ${f.name}`);
    }
    toast.loading(`Caricamento foto ${i + 1}/${files.length}…`, { id });
  }
  toast.success(`${urls.length} foto caricate`, { id });
  return urls;
};

export const GalleryView = ({ node, updateAttributes, selected }) => {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const images = (Array.isArray(node.attrs.images) ? node.attrs.images : []).map(toGalleryItem);

  const add = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    const urls = await uploadMany(files);
    setBusy(false);
    updateAttributes({ images: [...images, ...urls.map((src) => ({ src, caption: "" }))] });
  };

  return (
    <NodeViewWrapper className={`rounded-2xl border-2 p-3 ${selected ? "border-brand-pink" : "border-dashed border-brand-blue-deep/20"}`} data-testid="editor-gallery">
      <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold" contentEditable={false}>
        <span>Galleria · {images.length} foto</span>
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="inline-flex items-center gap-1 rounded-full bg-brand-pink px-3 py-1.5 text-white hover:bg-brand-pink-dark disabled:opacity-60" data-testid="gallery-add-photos">
          <ImagePlus className="size-4" /> {busy ? "Caricamento…" : "Aggiungi foto"}
        </button>
        <input ref={ref} type="file" accept="image/*" multiple hidden onChange={add} data-testid="gallery-add-input" />
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1" contentEditable={false}>
        {images.map((img, i) => (
          <div key={`${img.src}-${i}`} className="relative w-40 shrink-0">
            <img src={img.src} alt="" className="!h-28 !w-40 !max-w-none rounded-lg object-cover" />
            <button type="button" aria-label="Togli foto" onClick={() => updateAttributes({ images: images.filter((_, j) => j !== i) })}
              className="absolute right-1 top-1 rounded-full bg-white/95 p-1 text-brand-blue-deep shadow" data-testid={`gallery-remove-${i}`}>
              <X className="size-3" />
            </button>
            <input value={img.caption} maxLength={140} placeholder="Didascalia…" data-testid={`gallery-caption-${i}`}
              onChange={(e) => updateAttributes({ images: images.map((it, j) => (j === i ? { ...it, caption: e.target.value } : it)) })}
              onKeyDown={(e) => e.stopPropagation()}
              className="mt-1.5 w-full rounded-md border border-brand-blue-deep/15 bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-brand-pink/40" style={{ fontFamily: "Caveat, cursive", fontSize: 18 }} />
          </div>
        ))}
      </div>
    </NodeViewWrapper>
  );
};
