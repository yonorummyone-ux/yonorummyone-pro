import React, { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Link2 } from "lucide-react";
import { api } from "../lib/api";
import type { NewsItem } from "../lib/types";
import { stripHtml } from "../lib/helpers";
import { applySeo } from "../lib/seo";

export const NewsDetail: React.FC<{ slug: string; navigate: (to: string) => void }> = ({
  slug,
  navigate,
}) => {
  const [article, setArticle] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getNewsBySlug(slug)
      .then((res) => {
        const a = res.article;
        setArticle(a);
        applySeo({
          title: a.seo_title || `${a.headline} — YonoRummyOne`,
          description: a.seo_description || a.summary || stripHtml(a.content_html).slice(0, 155),
          keywords: a.seo_keywords,
          canonical: `${window.location.origin}/news/${a.slug}`,
          ogImage: a.og_image_url || a.cover_image,
          ogType: "article",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: a.headline,
            description: a.summary || a.seo_description,
            image: a.og_image_url || a.cover_image,
            datePublished: a.created_at,
            dateModified: a.updated_at || a.created_at,
          },
        });
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-slate-400">
        Loading article...
      </main>
    );
  }
  if (!article) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">Article Not Found</h1>
        <button
          onClick={() => navigate("/news")}
          className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
        >
          Back to News
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <button
        onClick={() => navigate("/news")}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400"
      >
        <ArrowLeft className="h-4 w-4" /> All News
      </button>

      <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-400">
            {article.category}
          </span>
          {article.created_at && (
            <span className="flex items-center gap-1 text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(article.created_at).toLocaleDateString("en-IN")}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold leading-tight text-white">
          {article.headline}
        </h1>

        {article.summary && (
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{article.summary}</p>
        )}

        {article.linked_app_name && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-300">
            <Link2 className="h-4 w-4" /> Related App: <strong>{article.linked_app_name}</strong>
          </div>
        )}

        {article.cover_image && (
          <div className="mt-5 aspect-video overflow-hidden rounded-xl border border-slate-800">
            <img
              src={article.cover_image}
              alt={article.headline}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div
          className="prose-dark mt-5 text-sm"
          dangerouslySetInnerHTML={{ __html: article.content_html }}
        />
      </article>
    </main>
  );
};
