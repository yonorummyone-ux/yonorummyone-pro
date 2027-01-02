import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Upload,
  UploadCloud,
  Eraser,
  Code2,
  Eye,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  X,
  Link2,
} from "lucide-react";
import type { AppItem, NewsItem } from "../../lib/types";
import {
  cleanHtmlString,
  compressImageToWebP,
  slugify,
  stripHtml,
} from "../../lib/helpers";

interface NewsEditorProps {
  initialArticle: Partial<NewsItem> | null;
  apps: AppItem[];
  onBack: () => void;
  onSave: (payload: Partial<NewsItem>, existingId: number | null) => Promise<void>;
}

const NEWS_CATEGORIES = [
  "Industry News",
  "App Update",
  "Security Alert",
  "Release Notes",
  "Guide & Review",
];

export const NewsEditor: React.FC<NewsEditorProps> = ({
  initialArticle,
  apps,
  onBack,
  onSave,
}) => {
  const existingId = initialArticle?.id ?? null;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");
  const [seoOpen, setSeoOpen] = useState(true);

  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);
  const ogFileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    headline: initialArticle?.headline ?? "",
    slug: initialArticle?.slug ?? "",
    status: (initialArticle?.status ?? "live") as "live" | "draft",
    cover_image: initialArticle?.cover_image ?? "",
    category: initialArticle?.category ?? "Industry News",
    linked_app_id: initialArticle?.linked_app_id ?? null,
    linked_app_name: initialArticle?.linked_app_name ?? "",
    summary: initialArticle?.summary ?? "",
    content_html: initialArticle?.content_html ?? "",
    seo_keywords: initialArticle?.seo_keywords ?? "",
    seo_title: initialArticle?.seo_title ?? "",
    seo_description: initialArticle?.seo_description ?? "",
    og_image_url: initialArticle?.og_image_url ?? "",
    auto_sync_seo: initialArticle?.auto_sync_seo ?? true,
  });

  const computedSlug = form.slug.trim()
    ? slugify(form.slug)
    : slugify(form.headline || "article-slug");

  const syncFromArticle = (source = form) => {
    const cleanTitle = source.headline.trim().slice(0, 58);
    const cleanDesc = (
      source.summary.trim() || stripHtml(source.content_html)
    ).slice(0, 155);
    const kw = [source.category, source.linked_app_name, "YonoRummyOne"]
      .filter(Boolean)
      .join(", ");
    return {
      ...source,
      slug: slugify(source.headline || source.slug || "article"),
      seo_title: cleanTitle,
      seo_description: cleanDesc,
      seo_keywords: source.seo_keywords || kw,
      og_image_url: source.og_image_url || source.cover_image,
    };
  };

  const updateField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (
        next.auto_sync_seo &&
        (key === "headline" || key === "summary" || key === "cover_image")
      ) {
        return {
          ...next,
          slug: key === "headline" ? slugify(String(value)) : next.slug,
          seo_title: key === "headline" ? String(value).slice(0, 58) : next.seo_title,
          seo_description:
            key === "summary" ? String(value).slice(0, 155) : next.seo_description,
          og_image_url:
            key === "cover_image" && (!prev.og_image_url || prev.og_image_url === prev.cover_image)
              ? String(value)
              : next.og_image_url,
        };
      }
      return next;
    });
  };

  const insertSnippet = (snippet: string) => {
    const el = contentRef.current;
    if (!el) {
      updateField("content_html", `${form.content_html}
${snippet}`.trim());
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = form.content_html;
    const next = val.slice(0, start) + snippet + val.slice(end);
    updateField("content_html", next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  const handleUpload = async (file: File | undefined, target: "cover" | "og") => {
    if (!file) return;
    try {
      const webp = await compressImageToWebP(file, 1280, 720, 0.82);
      if (target === "cover") updateField("cover_image", webp);
      else updateField("og_image_url", webp);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    }
  };

  const handleSave = async () => {
    setError("");
    if (!form.headline.trim()) {
      setError("Article Title (Headline) is required.");
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          slug: form.slug.trim() ? slugify(form.slug) : slugify(form.headline),
          og_image_url: form.og_image_url.trim() || form.cover_image.trim(),
        },
        existingId
      );
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 pb-32 text-slate-100">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 px-3 py-3 backdrop-blur sm:px-5">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
                  {existingId ? "Edit Article" : "New Article"}
                </h1>
                <button
                  type="button"
                  onClick={() =>
                    updateField("status", form.status === "live" ? "draft" : "live")
                  }
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    form.status === "live"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {form.status === "live" ? "● Live" : "Draft"}
                </button>
              </div>
              <div className="truncate font-mono text-[11px] text-emerald-400">
                /news/{computedSlug}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow shadow-emerald-950/60 hover:bg-emerald-500 disabled:opacity-50"
          >
            <UploadCloud className="h-4 w-4" />{" "}
            {saving ? "Uploading..." : "Upload & Publish"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-5 px-3 pt-5 sm:px-5">
        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* 1. Article Title */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            1. Article Title (Headline) *
          </label>
          <input
            required
            value={form.headline}
            onChange={(e) => updateField("headline", e.target.value)}
            placeholder="Write a clear, SEO-friendly news headline..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white"
          />
        </div>

        {/* 2. Cover Image URL + Upload + 16:9 Preview */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            2. Cover Image URL (16:9 Widescreen Ratio)
          </label>
          <div className="flex gap-2">
            <input
              value={form.cover_image}
              onChange={(e) => updateField("cover_image", e.target.value)}
              placeholder="https://... or upload from phone"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0], "cover")}
            />
            <button
              type="button"
              onClick={() => coverFileRef.current?.click()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-300"
            >
              <Upload className="h-4 w-4" /> Upload
            </button>
          </div>
          {form.cover_image && (
            <div className="mt-3 aspect-video max-w-md overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              <img
                src={form.cover_image}
                alt="Cover preview"
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* 3. Category & App Link */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <div className="mb-2.5 text-xs font-bold text-slate-300">
            3. Category &amp; App Link
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              >
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Linked App</label>
              <select
                value={form.linked_app_id ?? ""}
                onChange={(e) => {
                  const idVal = e.target.value ? Number(e.target.value) : null;
                  const match = apps.find((a) => a.id === idVal);
                  setForm((p) => ({
                    ...p,
                    linked_app_id: idVal,
                    linked_app_name: match?.name || "",
                  }));
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              >
                <option value="">-- Select an App to Link --</option>
                {apps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.version})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.linked_app_name && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3.5 py-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-300">
                <Link2 className="h-4 w-4" />
                <span>
                  Linked App: <strong>{form.linked_app_name}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, linked_app_id: null, linked_app_name: "" }))
                }
                className="flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-red-300 hover:bg-red-950"
              >
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          )}
        </div>

        {/* 4. Short Summary */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <label className="mb-1.5 block text-xs font-bold text-slate-300">
            4. Short Summary (News Cards &amp; Auto-SEO)
          </label>
          <textarea
            rows={3}
            value={form.summary}
            onChange={(e) => updateField("summary", e.target.value)}
            placeholder="Brief 1-2 sentence summary shown on news cards and synced to meta description..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
          />
        </div>

        {/* 5. Article Content */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-300">
              5. Article Content (HTML or Text)
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateField("content_html", cleanHtmlString(form.content_html))
                }
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
              >
                <Eraser className="h-3.5 w-3.5" /> Clean HTML
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("edit")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                  editorMode === "edit"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("preview")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                  editorMode === "preview"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                <Eye className="h-3.5 w-3.5" /> Preview
              </button>
            </div>
          </div>

          {editorMode === "edit" ? (
            <>
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {[
                                        { label: "H2", code: "\n<h2>Heading</h2>\n" },
                      { label: "H3", code: "\n<h3>Subheading</h3>\n" },
                      { label: "Paragraph", code: "\n<p>Paragraph text...</p>\n" },
                      { label: "Bold", code: "<strong>Bold</strong>" },
                      { label: "List", code: "\n<ul>\n  <li>Item 1</li>\n  <li>Item 2</li>\n</ul>\n" },
                      { label: "Quote", code: "\n<blockquote>Key quote or update note...</blockquote>\n" },

                  { label: "Link", code: '<a href="https://example.com">Link text</a>' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => insertSnippet(btn.code)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <textarea
                ref={contentRef}
                rows={12}
                value={form.content_html}
                onChange={(e) => updateField("content_html", e.target.value)}
                placeholder="Write article HTML or text here..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100"
              />
            </>
          ) : (
            <div
              className="prose-dark min-h-[240px] rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm"
              dangerouslySetInnerHTML={{
                __html: form.content_html || "<p>No content yet.</p>",
              }}
            />
          )}
        </div>

        {/* Collapsible SEO, URL Slug & Social Sharing Section */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900">
          <button
            type="button"
            onClick={() => setSeoOpen(!seoOpen)}
            className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-bold text-white"
          >
            <span>SEO, URL Slug &amp; Social Sharing</span>
            {seoOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {seoOpen && (
            <div className="space-y-4 border-t border-slate-800 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setForm((p) => syncFromArticle(p))}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync from Article
                </button>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.auto_sync_seo}
                    onChange={(e) => updateField("auto_sync_seo", e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Auto-Sync: {form.auto_sync_seo ? "ON" : "OFF"}
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    URL Slug
                  </label>
                  <input
                    value={form.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder={slugify(form.headline || "article-slug")}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-emerald-300"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    SEO Keywords (comma separated)
                  </label>
                  <input
                    value={form.seo_keywords}
                    onChange={(e) => updateField("seo_keywords", e.target.value)}
                    placeholder="app update, news, changelog"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Meta Title (max 58 chars)
                  </label>
                  <span
                    className={
                      form.seo_title.length > 58 ? "font-bold text-amber-400" : "text-emerald-400"
                    }
                  >
                    {form.seo_title.length} / 58
                  </span>
                </div>
                <input
                  value={form.seo_title}
                  onChange={(e) => updateField("seo_title", e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Meta Description (max 155 chars)
                  </label>
                  <span
                    className={
                      form.seo_description.length > 155
                        ? "font-bold text-amber-400"
                        : "text-emerald-400"
                    }
                  >
                    {form.seo_description.length} / 155
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={form.seo_description}
                  onChange={(e) => updateField("seo_description", e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Social Share OG Image URL (defaults to cover image)
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.og_image_url}
                    onChange={(e) => updateField("og_image_url", e.target.value)}
                    placeholder={form.cover_image || "https://..."}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                  <input
                    ref={ogFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], "og")}
                  />
                  <button
                    type="button"
                    onClick={() => ogFileRef.current?.click()}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-300"
                  >
                    <Upload className="h-4 w-4" /> Upload
                  </button>
                </div>
                {(form.og_image_url || form.cover_image) && (
                  <img
                    src={form.og_image_url || form.cover_image}
                    alt="OG Thumbnail"
                    className="mt-3 max-h-36 rounded-xl border border-slate-700 object-cover"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Upload & Publish Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 px-3 py-3 backdrop-blur sm:px-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <span
                className={`h-2 w-2 rounded-full ${
                  form.status === "live" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {form.status === "live" ? "Status: Live Article" : "Status: Draft"}
            </div>
            <div className="truncate font-mono text-[11px] text-slate-400">
              /news/{computedSlug}
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/60 hover:bg-emerald-500 disabled:opacity-50 sm:px-5 sm:text-sm"
          >
            <UploadCloud className="h-4 w-4" />
            {saving
              ? "Uploading..."
              : existingId
              ? "Upload & Update Article"
              : "Upload & Publish Article"}
          </button>
        </div>
      </div>
    </div>
  );
};
