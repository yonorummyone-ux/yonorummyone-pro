import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  LogOut,
  ExternalLink,
  Smartphone,
  Newspaper,
  Flag,
  Settings as SettingsIcon,
  CheckCircle2,
  Save,
  Download,
} from "lucide-react";
import { api, clearAuthToken } from "../lib/api";
import type { AppItem, NewsItem, ReportItem, SiteSettings } from "../lib/types";
import { AppEditor } from "../components/admin/AppEditor";
import { NewsEditor } from "../components/admin/NewsEditor";
import { usePwaInstall } from "../hooks/usePwaInstall";

interface AdminProps {
  navigate: (to: string) => void;
  onSettingsUpdated: () => void;
}

export const Admin: React.FC<AdminProps> = ({ navigate, onSettingsUpdated }) => {
  const [tab, setTab] = useState<"apps" | "news" | "reports" | "settings">("apps");
  const [view, setView] = useState<"dashboard" | "app-editor" | "news-editor">("dashboard");
  const [editingApp, setEditingApp] = useState<Partial<AppItem> | null>(null);
  const [editingNews, setEditingNews] = useState<Partial<NewsItem> | null>(null);

  const [apps, setApps] = useState<AppItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({});
  const [toast, setToast] = useState<{ message: string; livePath?: string } | null>(null);
  const [error, setError] = useState("");
  const { canInstall, promptInstall } = usePwaInstall();

  const showToast = (message: string, livePath?: string) => {
    setToast({ message, livePath });
    setTimeout(() => setToast(null), 6000);
  };

  const loadAll = async () => {
    try {
      const [aRes, nRes, rRes, sRes] = await Promise.all([
        api.getApps(true),
        api.getNews(true),
        api.getReports(),
        api.getSettings(),
      ]);
      setApps(aRes.apps || []);
      setNews(nRes.news || []);
      setReports(rRes.reports || []);
      setSettings(sRes.settings || {});
    } catch (err: any) {
      if (err.message?.includes("401") || err.message?.toLowerCase().includes("unauthorized")) {
        clearAuthToken();
        navigate("/admin/login");
      } else {
        setError(err.message);
      }
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Switch to Full-Screen App / Item Editor
  if (view === "app-editor") {
    return (
      <AppEditor
        initialApp={editingApp}
        siteUrl={settings.site_url || window.location.origin}
        onBack={() => {
          setEditingApp(null);
          setView("dashboard");
        }}
        onSave={async (payload, existingId) => {
          if (existingId) {
            const res = await api.updateApp(existingId, payload);
            showToast("App uploaded & updated on live website!", `/app/${res.app.slug}`);
          } else {
            const res = await api.createApp(payload);
            showToast("New app uploaded & published to live website!", `/app/${res.app.slug}`);
          }
          setEditingApp(null);
          setView("dashboard");
          loadAll();
        }}
      />
    );
  }

  // Switch to Full-Screen News / Article Editor
  if (view === "news-editor") {
    return (
      <NewsEditor
        initialArticle={editingNews}
        apps={apps}
        onBack={() => {
          setEditingNews(null);
          setView("dashboard");
        }}
        onSave={async (payload, existingId) => {
          if (existingId) {
            const res = await api.updateNews(existingId, payload);
            showToast("Article uploaded & updated!", `/news/${res.article.slug}`);
          } else {
            const res = await api.createNews(payload);
            showToast("Article uploaded & published to live website!", `/news/${res.article.slug}`);
          }
          setEditingNews(null);
          setView("dashboard");
          loadAll();
        }}
      />
    );
  }

  const totalClicks = apps.reduce((s, a) => s + (a.downloads_count || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 pb-16 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img src="/icon-192.png" alt="Logo" className="h-9 w-9 rounded-xl" />
            <div>
              <h1 className="text-sm font-extrabold text-white sm:text-base">
                YonoRummyOne Pro Admin
              </h1>
              <p className="text-[11px] text-emerald-400">Apps + News + SEO + AES-256 Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canInstall && (
              <button
                onClick={promptInstall}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Install Phone App
              </button>
            )}
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Live Site
            </button>
            <button
              onClick={() => {
                clearAuthToken();
                navigate("/admin/login");
              }}
              className="flex items-center gap-1 rounded-lg bg-red-600/20 px-2.5 py-1.5 text-xs font-semibold text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-5">
        {/* Stats */}
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="text-xs text-slate-400">Apps</div>
            <div className="text-xl font-extrabold text-white">{apps.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="text-xs text-slate-400">Articles</div>
            <div className="text-xl font-extrabold text-white">{news.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="text-xs text-slate-400">Open Reports</div>
            <div className="text-xl font-extrabold text-amber-400">
              {reports.filter((r) => r.status !== "resolved").length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="text-xs text-slate-400">Gateway Clicks</div>
            <div className="text-xl font-extrabold text-emerald-400">{totalClicks}</div>
          </div>
        </div>

        {/* Main Section Tabs */}
        <div className="mb-5 grid grid-cols-4 gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-1.5 text-xs font-bold">
          <button
            onClick={() => setTab("apps")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              tab === "apps" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Apps
          </button>
          <button
            onClick={() => setTab("news")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              tab === "news" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" /> News
          </button>
          <button
            onClick={() => setTab("reports")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              tab === "reports" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Flag className="h-3.5 w-3.5" /> Reports
          </button>
          <button
            onClick={() => setTab("settings")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 ${
              tab === "settings" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <SettingsIcon className="h-3.5 w-3.5" /> Settings
          </button>
        </div>

        {toast && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-4 py-3 text-xs font-semibold text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{toast.message}</span>
            </div>
            {toast.livePath && (
              <button
                onClick={() => navigate(toast.livePath!)}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <ExternalLink className="h-3.5 w-3.5" /> View on Live Website
              </button>
            )}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* APPS MODULE LIST */}
        {tab === "apps" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">App Catalog ({apps.length})</h2>
              <button
                onClick={() => {
                  setEditingApp(null);
                  setView("app-editor");
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" /> Add New App
              </button>
            </div>

            {apps.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center text-xs text-slate-400">
                No apps added yet. Tap <strong>+ Add New App</strong> to open the 6-tab App Editor (Basic, HTML, SEO, Images, Alerts, FAQs).
              </div>
            )}

            <div className="space-y-2.5">
              {apps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {app.icon_url ? (
                      <img
                        src={app.icon_url}
                        alt={app.name}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xs font-black text-emerald-400">
                        {app.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-white">{app.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            app.is_live
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {app.is_live ? "Live" : "Hidden"}
                        </span>
                        {app.badge_new && (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                            NEW
                          </span>
                        )}
                        {app.badge_hot && (
                          <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                            HOT
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-400">
                        /app/{app.slug} • {app.version} • {app.file_size} • {app.downloads_count} clicks
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      onClick={() => {
                        setEditingApp(app);
                        setView("app-editor");
                      }}
                      className="rounded-lg bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm(`Delete ${app.name}?`)) return;
                        await api.deleteApp(app.id);
                        showToast("App deleted");
                        loadAll();
                      }}
                      className="rounded-lg bg-red-950/60 p-2 text-red-400 hover:bg-red-900/60"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEWS MODULE LIST */}
        {tab === "news" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">News &amp; Articles ({news.length})</h2>
              <button
                onClick={() => {
                  setEditingNews(null);
                  setView("news-editor");
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" /> Write Article
              </button>
            </div>

            {news.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center text-xs text-slate-400">
                No articles yet. Tap <strong>+ Write Article</strong> to open the News &amp; SEO Editor.
              </div>
            )}

            <div className="space-y-2.5">
              {news.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-white">{item.headline}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          item.status === "live"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-400">
                      /news/{item.slug} • {item.category}
                      {item.linked_app_name ? ` • App: ${item.linked_app_name}` : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      onClick={() => {
                        setEditingNews(item);
                        setView("news-editor");
                      }}
                      className="rounded-lg bg-slate-800 p-2 text-slate-200"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm("Delete article?")) return;
                        await api.deleteNews(item.id);
                        showToast("Article deleted");
                        loadAll();
                      }}
                      className="rounded-lg bg-red-950/60 p-2 text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REPORTS */}
        {tab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
                No reports yet.
              </div>
            )}
            {reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-white">
                      {r.app_name}{" "}
                      <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-300">
                        {r.issue_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{r.details}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      onClick={async () => {
                        await api.updateReportStatus(
                          r.id,
                          r.status === "resolved" ? "open" : "resolved"
                        );
                        loadAll();
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        r.status === "resolved"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {r.status === "resolved" ? "Resolved" : "Mark Fixed"}
                    </button>
                    <button
                      onClick={async () => {
                        await api.deleteReport(r.id);
                        loadAll();
                      }}
                      className="rounded-lg bg-red-950/60 p-1.5 text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.saveSettings(settings);
              onSettingsUpdated();
              showToast("Site settings saved!");
            }}
            className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5"
          >
            <h2 className="text-sm font-bold text-white">Global Site &amp; SEO Settings</h2>
            {[
              { key: "site_name", label: "Site Name" },
              { key: "site_url", label: "Primary Domain URL (e.g. https://www.yonorummyone.com)" },
              { key: "tagline", label: "Tagline" },
              { key: "banner_text", label: "Top Announcement Banner" },
              { key: "seo_title", label: "Homepage SEO Title" },
              { key: "seo_description", label: "Homepage SEO Description" },
              { key: "contact_info", label: "Contact Info (Footer & Info Page)" },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  {field.label}
                </label>
                <input
                  value={settings[field.key] || ""}
                  onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            ))}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">Disclaimer</label>
              <textarea
                rows={3}
                value={settings.disclaimer || ""}
                onChange={(e) => setSettings({ ...settings, disclaimer: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">
                Privacy Policy
              </label>
              <textarea
                rows={3}
                value={settings.privacy_policy || ""}
                onChange={(e) => setSettings({ ...settings, privacy_policy: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
            >
              <Save className="h-4 w-4" /> Save Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
