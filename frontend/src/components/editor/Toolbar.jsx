import { useRef } from "react";
import { toast } from "sonner";
import {
  AlignCenter, AlignLeft, AlignRight, BadgePercent, Bold, GalleryHorizontal, Heading2, Heading3, Highlighter, ImagePlus, Italic, Link2, List, ListOrdered,
  Minus, Music, Pilcrow, Quote, Redo2, ShoppingBag, Strikethrough, Underline, Undo2, Video, Youtube,
} from "lucide-react";
import { uploadFile } from "@/lib/api";
import { spotifyEmbedFromUrl } from "./extensions";
import { uploadMany } from "./GalleryView";

const FONTS = [
  { label: "Bricolage", value: "Bricolage Grotesque" },
  { label: "Instrument Serif", value: "Instrument Serif" },
  { label: "Scritto a mano", value: "Caveat" },
  { label: "Georgia", value: "Georgia" },
  { label: "Macchina da scrivere", value: "Courier Prime" },
];
const SIZES = ["14px", "16px", "18px", "22px", "28px", "36px", "48px"];
const COLORS = ["#101b45", "#ef4db4", "#4caac9", "#2b4fc9", "#c42d8c", "#2f7a4f", "#e07a2f", "#6b7280"];

const Btn = ({ onClick, active, label, children, testId }) => (
  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClick} title={label} aria-label={label} data-testid={testId}
    className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors ${active ? "bg-brand-pink text-white" : "text-brand-blue-deep hover:bg-brand-pink-soft"}`}>
    {children}
  </button>
);

const Sep = () => <span className="mx-1 h-6 w-px shrink-0 bg-brand-blue-deep/15" />;

const selectCls = "h-9 shrink-0 rounded-lg border border-brand-blue-deep/15 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand-pink/40";

const useUploader = (editor) => async (file, insert) => {
  const id = toast.loading(`Caricamento di ${file.name}… 0%`);
  try {
    const res = await uploadFile(file, (p) => toast.loading(`Caricamento di ${file.name}… ${p}%`, { id }));
    insert(res.url);
    toast.success("Caricato", { id });
  } catch (e) {
    toast.error("Caricamento non riuscito", { id });
  }
};

const MediaButtons = ({ editor }) => {
  const imgRef = useRef(null);
  const vidRef = useRef(null);
  const audRef = useRef(null);
  const galRef = useRef(null);
  const addGallery = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    const images = await uploadMany(files);
    if (images.length) editor.chain().focus().insertContent({ type: "gallery", attrs: { images } }).createParagraphNear().run();
  };
  const upload = useUploader(editor);
  const pick = (ref, insert) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) upload(file, insert);
  };
  const embed = () => {
    const url = window.prompt("Incolla un link YouTube o Spotify");
    if (!url) return;
    const sp = spotifyEmbedFromUrl(url);
    if (sp) return editor.chain().focus().insertContent({ type: "spotifyEmbed", attrs: sp }).createParagraphNear().run();
    if (!editor.chain().focus().setYoutubeVideo({ src: url }).createParagraphNear().run()) toast.error("Link non riconosciuto: usa un link YouTube o Spotify");
  };
  return (
    <>
      <input ref={imgRef} type="file" accept="image/*" hidden onChange={pick(imgRef, (src) => editor.chain().focus().setImage({ src }).createParagraphNear().run())} data-testid="editor-image-input" />
      <input ref={vidRef} type="file" accept="video/*" hidden onChange={pick(vidRef, (src) => editor.chain().focus().insertContent({ type: "video", attrs: { src } }).createParagraphNear().run())} data-testid="editor-video-input" />
      <input ref={audRef} type="file" accept="audio/*" hidden onChange={pick(audRef, (src) => editor.chain().focus().insertContent({ type: "audio", attrs: { src } }).createParagraphNear().run())} data-testid="editor-audio-input" />
      <input ref={galRef} type="file" accept="image/*" multiple hidden onChange={addGallery} data-testid="editor-gallery-input" />
      <Btn label="Inserisci immagine" onClick={() => imgRef.current?.click()} testId="tb-image"><ImagePlus className="size-4" /></Btn>
      <Btn label="Galleria di foto scorrevole" onClick={() => galRef.current?.click()} testId="tb-gallery"><GalleryHorizontal className="size-4" /></Btn>
      <Btn label="Inserisci video (file)" onClick={() => vidRef.current?.click()} testId="tb-video"><Video className="size-4" /></Btn>
      <Btn label="Inserisci musica (mp3)" onClick={() => audRef.current?.click()} testId="tb-audio"><Music className="size-4" /></Btn>
      <Btn label="Link YouTube o Spotify" onClick={embed} testId="tb-embed"><Youtube className="size-4" /></Btn>
    </>
  );
};

export const Toolbar = ({ editor }) => {
  if (!editor) return null;
  const c = () => editor.chain().focus();
  const ts = editor.getAttributes("textStyle");
const normalizeUrl = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

const setLink = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      return toast.error("Seleziona prima la parola da collegare");
    }
    const prev = editor.getAttributes("link").href || "";
    const raw = window.prompt("Indirizzo del link (lascia vuoto per rimuoverlo)", prev);
    if (raw === null) return;
    const url = normalizeUrl(raw);
    if (!url) return c().setTextSelection({ from, to }).unsetLink().run();
    c().setTextSelection({ from, to }).extendMarkRange("link").setLink({ href: url }).run();
  };

 const setAffiliate = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      return toast.error("Seleziona prima la parola da collegare");
    }
    const prev = editor.getAttributes("link").href || "";
    const raw = window.prompt("Link affiliato (lascia vuoto per rimuoverlo)", prev);
    if (raw === null) return;
    const url = normalizeUrl(raw);
    if (!url) {
      editor.chain().focus().setTextSelection({ from, to }).unsetLink().run();
      return;
    }

    editor
      .chain()
      .focus()
      .setTextSelection({ from, to })
      .extendMarkRange("link")
      .setLink({
        href: url,
        target: "_blank",
        rel: "sponsored nofollow noopener",
        class: "affiliate-link",
      })
      .run();
  };

    editor
      .chain()
      .focus()
      .setTextSelection({ from, to })
      .setMark("link", {
        href: url,
        target: "_blank",
        rel: "sponsored nofollow noopener",
        class: "affiliate-link",
      })
      .run();
  };
  return (
    <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-brand-blue-deep/10 bg-white/95 p-2 shadow-sm backdrop-blur sm:flex-wrap sm:overflow-visible" data-testid="editor-toolbar">
      <Btn label="Annulla" onClick={() => c().undo().run()} testId="tb-undo"><Undo2 className="size-4" /></Btn>
      <Btn label="Ripeti" onClick={() => c().redo().run()} testId="tb-redo"><Redo2 className="size-4" /></Btn>
      <Sep />
      <Btn label="Paragrafo" active={editor.isActive("paragraph")} onClick={() => c().setParagraph().run()} testId="tb-paragraph"><Pilcrow className="size-4" /></Btn>
      <Btn label="Titolo grande" active={editor.isActive("heading", { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()} testId="tb-h2"><Heading2 className="size-4" /></Btn>
      <Btn label="Titolo piccolo" active={editor.isActive("heading", { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()} testId="tb-h3"><Heading3 className="size-4" /></Btn>
      <Sep />
      <select aria-label="Carattere" className={selectCls} value={ts.fontFamily || ""} data-testid="tb-font-family"
        onChange={(e) => (e.target.value ? c().setFontFamily(e.target.value).run() : c().unsetFontFamily().run())}>
        <option value="">Carattere</option>
        {FONTS.map((f) => <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>)}
      </select>
      <select aria-label="Dimensione" className={selectCls} value={ts.fontSize || ""} data-testid="tb-font-size"
        onChange={(e) => (e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run())}>
        <option value="">Dimensione</option>
        {SIZES.map((s) => <option key={s} value={s}>{s.replace("px", "")}</option>)}
      </select>
      <Sep />
      <Btn label="Grassetto" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()} testId="tb-bold"><Bold className="size-4" /></Btn>
      <Btn label="Corsivo" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()} testId="tb-italic"><Italic className="size-4" /></Btn>
      <Btn label="Sottolineato" active={editor.isActive("underline")} onClick={() => c().toggleUnderline().run()} testId="tb-underline"><Underline className="size-4" /></Btn>
      <Btn label="Barrato" active={editor.isActive("strike")} onClick={() => c().toggleStrike().run()} testId="tb-strike"><Strikethrough className="size-4" /></Btn>
      <Btn label="Evidenzia" active={editor.isActive("highlight")} onClick={() => c().toggleHighlight({ color: "#fbd6ee" }).run()} testId="tb-highlight"><Highlighter className="size-4" /></Btn>
      <Btn label="Link" active={editor.isActive("link") && !editor.getAttributes("link").class} onClick={setLink} testId="tb-link"><Link2 className="size-4" /></Btn>
      <Btn label="Link affiliato" active={editor.getAttributes("link").class === "affiliate-link"} onClick={setAffiliate} testId="tb-affiliate"><BadgePercent className="size-4" /></Btn>
      <Btn label="Prodotti consigliati" onClick={() => c().insertContent({ type: "productBox" }).createParagraphNear().run()} testId="tb-products"><ShoppingBag className="size-4" /></Btn>
      <Sep />
      <div className="flex items-center gap-1" data-testid="tb-colors">
        {COLORS.map((col) => (
          <button key={col} type="button" title={col} aria-label={`Colore ${col}`} onMouseDown={(e) => e.preventDefault()} onClick={() => c().setColor(col).run()}
            className={`size-6 shrink-0 rounded-full ring-offset-2 transition-transform hover:scale-110 ${ts.color === col ? "ring-2 ring-brand-blue-deep" : ""}`} style={{ background: col }} />
        ))}
        <label className="relative size-6 shrink-0 cursor-pointer overflow-hidden rounded-full border border-brand-blue-deep/20 bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" title="Altro colore">
          <input type="color" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => c().setColor(e.target.value).run()} data-testid="tb-color-custom" />
        </label>
      </div>
      <Sep />
      <Btn label="Allinea a sinistra" active={editor.isActive({ textAlign: "left" })} onClick={() => c().setTextAlign("left").run()} testId="tb-align-left"><AlignLeft className="size-4" /></Btn>
      <Btn label="Centra" active={editor.isActive({ textAlign: "center" })} onClick={() => c().setTextAlign("center").run()} testId="tb-align-center"><AlignCenter className="size-4" /></Btn>
      <Btn label="Allinea a destra" active={editor.isActive({ textAlign: "right" })} onClick={() => c().setTextAlign("right").run()} testId="tb-align-right"><AlignRight className="size-4" /></Btn>
      <Btn label="Elenco puntato" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()} testId="tb-bullet"><List className="size-4" /></Btn>
      <Btn label="Elenco numerato" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()} testId="tb-ordered"><ListOrdered className="size-4" /></Btn>
      <Btn label="Citazione" active={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()} testId="tb-quote"><Quote className="size-4" /></Btn>
      <Btn label="Linea divisoria" onClick={() => c().setHorizontalRule().run()} testId="tb-hr"><Minus className="size-4" /></Btn>
      <Sep />
      <MediaButtons editor={editor} />
    </div>
  );
};
