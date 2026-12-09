import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { Image } from "@tiptap/extension-image";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { TextAlign } from "@tiptap/extension-text-align";
import { Highlight } from "@tiptap/extension-highlight";
import { Youtube } from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import { Audio, Gallery, ProductBox, SpotifyEmbed, Video } from "./extensions";
import { Toolbar } from "./Toolbar";

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: false,
  }),
  Link.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        class: {
          default: null,
          parseHTML: (element) => element.getAttribute("class"),
          renderHTML: (attributes) => {
            if (!attributes.class) return {};
            return { class: attributes.class };
          },
        },
      };
    },
  }).configure({
    openOnClick: false,
    HTMLAttributes: {
      class: "text-brand-pink underline decoration-brand-pink/60 underline-offset-2 font-semibold cursor-pointer",
    },
  }),
  Image.configure({ resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 80 } }),
  TextStyleKit,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  Highlight.configure({ multicolor: true }),
  Youtube.configure({ width: 640, height: 360, nocookie: true }),
  Placeholder.configure({ placeholder: "Inizia a raccontare…" }),
  Video,
  Audio,
  SpotifyEmbed,
  Gallery,
  ProductBox,
];

export const RichEditor = ({ initialHtml, onChange }) => {
  const editor = useEditor({
    extensions,
    content: initialHtml || "",
    immediatelyRender: true,
    editorProps: { attributes: { class: "article-content min-h-[50vh] outline-none", "data-testid": "editor-content" } },
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  useEffect(() => {
    if (editor && initialHtml !== undefined && editor.getHTML() !== initialHtml && editor.isEmpty) {
      editor.commands.setContent(initialHtml || "");
    }
  }, [editor, initialHtml]);

  return (
    <div>
      <div className="sticky top-[104px] z-30 sm:top-[76px]" data-lenis-prevent>
        <Toolbar editor={editor} />
      </div>
      <div className="mt-6 rounded-2xl border border-brand-blue-deep/10 bg-white px-5 py-8 sm:px-10" onClick={() => editor?.commands.focus()}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};
