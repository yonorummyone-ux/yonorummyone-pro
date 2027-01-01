import React, { useEffect, useState } from "react";
import { Newspaper, Calendar } from "lucide-react";
import { api } from "../lib/api";
import type { NewsItem } from "../lib/types";
import { applySeo } from "../lib/seo";

export const News: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const [articles, setArticles] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applySeo({
      title: "News & App Updates — YonoRummyOne",
      description: "Read latest app updates, industry news, security alerts, and release notes.",
      canonical: `${window.location.origin}/news`,
    });
    api
      .getNews(false)
      .then((res) => setArticles(res.news || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-5 flex items-center gap-2.5">
        <Newspaper className="h-6 w-6 text-emerald-400" />
        <div>
          <h1 className="text-xl font-extrabold text-white">News &amp; App Updates</h1>
          <p className="text-xs text-slate-400">Industry news, release logs &amp; verified alerts</p>
        </div>
      </div>

      {loading && <div className="text-sm text-slate-400">Loading articles...</div>}
      {!loading && articles.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No news articles published yet.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {articles.map((item) => (
          <article
            key={item.id}
            onClick={() => navigate(`/news/${item.slug}`)}
            className="cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 transition hover:border-emerald-500/40"
          >
            {item.cover_image && (
              <div className="aspect-video w-full overflow-hidden bg-slate-950">
                <img
                  src={item.cover_image}
                  alt={item.headline}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="p-4">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-400">
                  {item.category}
                </span>
                {item.linked_app_name && (
                  <span className="text-slate-400">{item.linked_app_name}</span>
                )}
              </div>
              <h2 className="mt-2 text-base font-bold text-white">{item.headline}</h2>
              {item.summary && (
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">{item.summary}</p>
              )}
              {item.created_at && (
                <div className="mt-3 flex items-center gap-1 text-[11px] text-slate-500">
                  <Calendar className="h-3 w-3" />
                  {new Date(item.created_at).toLocaleDateString("en-IN")}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
};
