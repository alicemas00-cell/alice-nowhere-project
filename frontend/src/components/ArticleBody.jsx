import { memo, useEffect, useRef } from "react";

const ARROW = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function enhanceGalleries(root, onOpen) {
  root.querySelectorAll(".article-gallery").forEach((g, gi) => {
    if (g.dataset.enhanced) return;
    g.dataset.enhanced = "1";
    const items = [...g.querySelectorAll("img")].map((img) => ({ src: img.getAttribute("src"), caption: img.closest("figure")?.querySelector("figcaption")?.textContent || "" }));
    g.querySelectorAll("img").forEach((img, i) => {
      img.setAttribute("data-testid", `gallery-${gi}-photo-${i}`);
      img.onclick = () => onOpen(items, i);
    });
    if (g.children.length < 2) return;
    const wrap = document.createElement("div");
    wrap.className = "gallery-wrap";
    g.parentNode.insertBefore(wrap, g);
    wrap.appendChild(g);
    const step = (dir) => {
      const w = g.firstElementChild.getBoundingClientRect().width + 12;
      const atEnd = g.scrollLeft + g.clientWidth >= g.scrollWidth - 4;
      const atStart = g.scrollLeft <= 4;
      if (dir > 0 && atEnd) g.scrollTo({ left: 0 });
      else if (dir < 0 && atStart) g.scrollTo({ left: g.scrollWidth });
      else g.scrollBy({ left: dir * w });
    };
    [["prev", -1, "M15 18l-6-6 6-6", "Foto precedente"], ["next", 1, "M9 18l6-6-6-6", "Foto successiva"]].forEach(([cls, dir, d, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `gallery-btn ${cls}`;
      b.setAttribute("aria-label", label);
      b.setAttribute("data-testid", `gallery-${gi}-${cls}`);
      b.innerHTML = ARROW(d);
      b.onclick = () => step(dir);
      wrap.appendChild(b);
    });
  });
}

export const ArticleBody = memo(({ html, onOpen, className = "mt-8", testId = "article-content" }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) enhanceGalleries(ref.current, onOpen);
  }, [html, onOpen]);
  return <div ref={ref} className={`article-content ${className}`} data-testid={testId} dangerouslySetInnerHTML={{ __html: html }} />;
});
