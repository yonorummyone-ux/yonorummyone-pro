interface SeoConfig {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applySeo(cfg: SeoConfig) {
  document.title = cfg.title || "YonoRummyOne";
  upsertMeta("name", "description", cfg.description || "");
  upsertMeta("name", "keywords", cfg.keywords || "");
  upsertMeta("property", "og:title", cfg.title || "");
  upsertMeta("property", "og:description", cfg.description || "");
  upsertMeta("property", "og:type", cfg.ogType || "website");
  upsertMeta("property", "og:url", cfg.canonical || window.location.href);
  upsertMeta("property", "og:image", cfg.ogImage || `${window.location.origin}/icon-512.png`);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", cfg.title || "");
  upsertMeta("name", "twitter:description", cfg.description || "");

  // Canonical link
  let canonicalEl = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  const href = cfg.canonical || window.location.href;
  if (!canonicalEl) {
    canonicalEl = document.createElement("link");
    canonicalEl.rel = "canonical";
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.href = href;

  // JSON-LD Structured Data
  document.head.querySelectorAll('script[data-yro-ld="1"]').forEach((n) => n.remove());
  if (cfg.jsonLd) {
    const items = Array.isArray(cfg.jsonLd) ? cfg.jsonLd : [cfg.jsonLd];
    for (const item of items) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-yro-ld", "1");
      script.textContent = JSON.stringify(item);
      document.head.appendChild(script);
    }
  }
}
