import { Node, mergeAttributes, ReactNodeViewRenderer } from "@tiptap/react";
import { GalleryView } from "./GalleryView";
import { ProductBoxView as ProductBoxViews } from "./ProductBoxViews";

const SPONSORED = { target: "_blank", rel: "sponsored nofollow noopener" };

export const ProductBox = Node.create({
  name: "productBox",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      products: {
        default: [{ photo: "", name: "", desc: "", url: "" }],
        parseHTML: (el) => [...el.querySelectorAll(".product-card")].map((c) => ({
          photo: c.querySelector("img")?.getAttribute("src") || "",
          name: c.querySelector("h4")?.textContent || "",
          desc: c.querySelector("p")?.textContent || "",
          url: c.querySelector("a")?.getAttribute("href") || "",
        })),
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-products]" }];
  },
  renderHTML({ node }) {
    const cards = (node.attrs.products || []).filter((p) => p.name || p.url).map((p) => [
      "div", { class: "product-card" },
      ...(p.photo ? [["img", { src: p.photo, alt: p.name, loading: "lazy" }]] : []),
      ["h4", {}, p.name || "Prodotto"],
      ...(p.desc ? [["p", {}, p.desc]] : []),
      ...(p.url ? [["a", { href: p.url, class: "product-buy", ...SPONSORED }, "Acquista"]] : []),
    ]);
    return ["div", { "data-products": "true", class: "product-box" }, ["span", { class: "product-box-title" }, "Prodotti consigliati"], ["div", { class: "product-grid" }, ...cards]];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ProductBoxViews);
  },
});

const mediaNode = (name, extra) =>
  Node.create({
    name,
    group: "block",
    atom: true,
    draggable: true,
    addAttributes() {
      return { src: { default: null } };
    },
    parseHTML() {
      return [{ tag: `${name}[src]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return [name, mergeAttributes(extra, HTMLAttributes)];
    },
  });

export const Video = mediaNode("video", { controls: "true", preload: "metadata", playsinline: "true", class: "article-video" });
export const Audio = mediaNode("audio", { controls: "true", preload: "metadata", class: "article-audio" });

export const SpotifyEmbed = Node.create({
  name: "spotifyEmbed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { src: { default: null }, height: { default: "152" } };
  },
  parseHTML() {
    return [{ tag: "iframe[data-spotify]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["iframe", mergeAttributes(HTMLAttributes, {
      "data-spotify": "true", width: "100%", frameborder: "0", loading: "lazy", class: "article-spotify",
      allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
    })];
  },
});

export const toGalleryItem = (x) => (typeof x === "string" ? { src: x, caption: "" } : { src: x?.src, caption: x?.caption || "" });

export const Gallery = Node.create({
  name: "gallery",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      images: {
        default: [],
        parseHTML: (el) => [...el.querySelectorAll("img")].map((img) => ({
          src: img.getAttribute("src"),
          caption: img.closest("figure")?.querySelector("figcaption")?.textContent || "",
        })).filter((i) => i.src),
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },
  renderHTML({ node }) {
    const items = (node.attrs.images || []).map(toGalleryItem).map(({ src, caption }) =>
      caption ? ["figure", {}, ["img", { src, alt: caption, loading: "lazy" }], ["figcaption", {}, caption]] : ["figure", {}, ["img", { src, alt: "", loading: "lazy" }]]
    );
    return ["div", { "data-gallery": "true", class: "article-gallery" }, ...items];
  },
  addNodeView() {
    return ReactNodeViewRenderer(GalleryView);
  },
});

export function spotifyEmbedFromUrl(url) {
  const m = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/);
  if (!m) return null;
  return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, height: m[1] === "track" || m[1] === "episode" ? "152" : "352" };
}
