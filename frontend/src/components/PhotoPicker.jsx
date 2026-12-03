import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { uploadFile } from "@/lib/api";

export const PhotoPicker = ({ url, onChange, testId, className = "size-28", label = "Foto" }) => {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onChange((await uploadFile(file)).url);
    } catch (err) {
      toast.error("Caricamento non riuscito");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={() => ref.current?.click()} disabled={busy} data-testid={testId}
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-brand-blue-deep/25 bg-brand-pink-soft/40 text-xs font-semibold ${className}`}>
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} data-testid={`${testId}-input`} />
      {url ? <img src={url} alt="" className="absolute inset-0 !h-full !w-full !max-w-none object-cover" /> : <span className="flex flex-col items-center gap-1"><ImagePlus className="size-5" />{busy ? "…" : label}</span>}
      {busy && url && <span className="absolute inset-0 grid place-items-center bg-white/70">…</span>}
    </button>
  );
};
