import React, { useEffect, useState } from "react";
import { Search, Star, Sparkles, ShieldCheck, Flame, Clock, ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import type { AppItem, SiteSettings } from "../lib/types";
import { safeJsonParse } from "../lib/helpers";
import { applySeo } from "../lib/seo";

interface HomeProps {
  settings: SiteSettings;
  navigate: (to: string) => void;
}

export const Home: React.FC<HomeProps> = ({ settings, navigate }) => {
  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All apps");

  useEffect(() => {
    applySeo({
      title: settings.seo_title || "YonoRummyOne — Verified App Directory",
      description:
        settings.seo_description ||
        "Explore verified Android apps, video reviews, alerts, and FAQs on YonoRummyOne.",
      canonical: `${window.location.origin}/`,
    });
  }, [settings]);

  useEffect(() => {
    api
      .getApps(false)
      .then((res) => setApps(res.apps || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const getAppCategories = (a: AppItem): string[] => {
    const base = safeJsonParse<string[]>(a.categories, ["All apps"]);
    const extra = (a.custom_categories || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set([...base, ...extra]));
  };

  const allCategories = [
    "All apps",
    ...Array.from(
      new Set(apps.flatMap(getAppCategories).filter((c) => c && c !== "All apps"))
    ),
  ];

  const filtered = apps.filter((app) => {
    const cats = getAppCategories(app);
    const matchCat = category === "All apps" || cats.includes(category);
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.developer.toLowerCase().includes(q) ||
      cats.some((c) => c.toLowerCase().includes(q));
    return matchCat && matchQ;
  });

  const statusColor = (status: string) => {
    if (status.includes("Green")) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    if (status.includes("Yellow")) return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    if (status.includes("Blue")) return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    return "bg-slate-800 text-slate-300 border-slate-700";
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      {settings.banner_text && (
        <div className="mb-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{settings.banner_text}</span>
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white sm:text-2xl">
            {settings.site_name || "YonoRummyOne"}
          </h1>
          <p className="text-xs text-slate-400 sm:text-sm">
            {settings.tagline || "Verified App Directory, Latest Versions & Industry News"}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search apps, developer..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {allCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? "bg-emerald-600 text-white"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          Loading verified catalog...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
          No apps published yet. Add apps from /admin/login.
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        {filtered.map((app) => (
          <div
            key={app.id}
            onClick={() => navigate(`/app/${app.slug}`)}
            className="group cursor-pointer rounded-2xl border border-slate-800 bg-slate-900/80 p-4 transition hover:border-emerald-500/50"
          >
            <div className="flex items-start gap-3.5">
              <div className="relative h-16 w-16 shrink-0">
                {app.icon_url ? (
                  <img
                    src={app.icon_url}
                    alt={app.name}
                    className="h-16 w-16 rounded-2xl border border-slate-700 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-lg font-black text-white">
                    {app.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                {app.badge_new && (
                  <span className="absolute -left-1.5 -top-1.5 rounded-md bg-cyan-500 px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-950 shadow">
                    NEW
                  </span>
                )}
                {app.badge_hot && (
                  <span className="absolute -bottom-1.5 -right-1.5 flex items-center gap-0.5 rounded-md bg-red-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white shadow">
                    <Flame className="h-2.5 w-2.5" /> HOT
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="truncate text-base font-bold text-white group-hover:text-emerald-300">
                    {app.name}
                  </h2>
                  <span className="flex shrink-0 items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-xs font-bold text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {app.rating || "4.8"}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <span className={`rounded border px-1.5 py-0.5 font-semibold ${statusColor(app.app_status)}`}>
                    <ShieldCheck className="mr-0.5 inline h-3 w-3" />
                    {app.app_status.split(" - ")[0]}
                  </span>
                  <span>{app.version}</span>
                  <span>•</span>
                  <span>{app.file_size}</span>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="truncate text-slate-500">By {app.developer}</span>
                  {app.coming_soon ? (
                    <span className="flex items-center gap-1 font-bold text-amber-400">
                      <Clock className="h-3.5 w-3.5" /> Coming Soon
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-bold text-emerald-400">
                      Open Page <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
};
