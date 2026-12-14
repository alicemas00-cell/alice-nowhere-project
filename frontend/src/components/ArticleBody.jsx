import { memo, useCallback, useEffect, useRef, useState } from "react";
import { CONSENT_EVENT_NAME, hasConsentCategory } from "@/components/CookieBanner";

const ARROW = (d) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

const isYouTubeIframe = (iframe) => {
  const src = iframe.getAttribute("src") || iframe.dataset.ytSrc || "";
  return /youtube\.com\/embed|youtube-nocookie\.com\/embed|youtu\.be\//i.test(src);
};

function syncYouTubeIframes(root, allowMedia) {
  root.querySelectorAll("iframe").forEach((iframe) => {
    if (!isYouTubeIframe(iframe)) return;

    const originalSrc = iframe.getAttribute("src") || iframe.dataset.ytSrc || "";
    if (originalSrc && !iframe.dataset.ytSrc) {
      iframe.dataset.ytSrc = originalSrc;
    }

    const parent = iframe.parentElement;
    const existingPlaceholder = parent?.querySelector(
      `[data-yt-placeholder-for="${iframe.dataset.ytSrc}"]`
    );

    if (allowMedia) {
      if (iframe.dataset.ytSrc && iframe.getAttribute("src") !== iframe.dataset.ytSrc) {
        iframe.setAttribute("src", iframe.dataset.ytSrc);
      }
      iframe.style.display = "";
      if (existingPlaceholder) {
        existingPlaceholder.remove();
      }
    } else {
      if (iframe.getAttribute("src")) {
        iframe.removeAttribute("src");
      }
      iframe.style.display = "none";

      if (!existingPlaceholder && parent) {
        const box = document.createElement("div");
        box.setAttribute("data-yt-placeholder-for", iframe.dataset.ytSrc || "");
        box.className =
          "my-6 rounded-2xl border border-brand-blue-deep/15 bg-white/85 p-6 text-center";

        const title = document.createElement("p");
        title.className = "text-sm font-bold text-brand-blue-deep";
        title.textContent = "Video di YouTube bloccato per tutela della privacy";

        const desc = document.createElement("p");
        desc.className = "mt-1.5 text-xs text-brand-blue-deep/75";
        desc.textContent =
          "Il caricamento di questo contenuto esterno può comportare connessioni e cookie di terze parti.";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className =
          "mt-4 inline-flex items-center justify-center rounded-full bg-brand-pink px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pink-dark";
        btn.textContent = "Carica video di YouTube";
        btn.onclick = () => {
          window.dispatchEvent(
            new CustomEvent(CONSENT_EVENT_NAME, {
              detail: { necessary: true, analytics: hasConsentCategory("analytics"), media: true },
            })
          );
          try {
            const raw = localStorage.getItem("anhp_cookie_consent");
            const current = raw ? JSON.parse(raw) : { necessary: true, analytics: false };
            localStorage.setItem(
              "anhp_cookie_consent",
              JSON.stringify({
                ...current,
                necessary: true,
                media: true,
                updatedAt: new Date().toISOString(),
              })
            );
          } catch {
            // ignora errori di storage
          }
          syncYouTubeIframes(root, true);
        };

        box.appendChild(title);
        box.appendChild(desc);
        box.appendChild(btn);
        iframe.insertAdjacentElement("afterend", box);
      }
    }
  });
}

function enhanceGalleries(root, onOpen) {
  root.querySelectorAll(".article-gallery").forEach((g, gi) => {
    if (g.dataset.enhanced) return;
    g.dataset.enhanced = "1";
    const items = [...g.querySelectorAll("img")].map((img) => ({
      src: img.getAttribute("src"),
      caption: img.closest("figure")?.querySelector("figcaption")?.textContent || "",
    }));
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
    [
      ["prev", -1, "M15 18l-6-6 6-6", "Foto precedente"],
      ["next", 1, "M9 18l6-6-6-6", "Foto successiva"],
    ].forEach(([cls, dir, d, label]) => {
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

export const ArticleBody = memo(
  ({ html, onOpen, className = "mt-8", testId = "article-content" }) => {
    const ref = useRef(null);
    const [mediaAllowed, setMediaAllowed] = useState(() => hasConsentCategory("media"));

    const refreshConsent = useCallback(() => {
      setMediaAllowed(hasConsentCategory("media"));
    }, []);

    useEffect(() => {
      window.addEventListener(CONSENT_EVENT_NAME, refreshConsent);
      return () => window.removeEventListener(CONSENT_EVENT_NAME, refreshConsent);
    }, [refreshConsent]);

    useEffect(() => {
      if (!ref.current) return;
      enhanceGalleries(ref.current, onOpen);
      syncYouTubeIframes(ref.current, mediaAllowed);
    }, [html, onOpen, mediaAllowed]);

    return (
      <div
        ref={ref}
        className={`article-content ${className}`}
        data-testid={testId}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
);
