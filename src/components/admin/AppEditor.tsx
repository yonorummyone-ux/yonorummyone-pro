import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  Eraser,
  Upload,
  UploadCloud,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  AlertOctagon,
  AlertTriangle,
  Lightbulb,
  HelpCircle,
  Search,
  Code2,
  Eye,
  Lock,
} from "lucide-react";
import type { AppItem, FaqItem, GalleryImage } from "../../lib/types";
import {
  cleanHtmlString,
  compressImageToWebP,
  renderAlertMarkdown,
  safeJsonParse,
  slugify,
  stripHtml,
} from "../../lib/helpers";

interface AppEditorProps {
  initialApp: Partial<AppItem> | null;
  siteUrl: string;
  onBack: () => void;
  onSave: (payload: Partial<AppItem>, existingId: number | null) => Promise<void>;
}

const PRESET_CATEGORIES = ["All apps", "Yono Apps", "Card app", "Rummy Apps", "New Releases"];
const STATUS_OPTIONS = [
  "Verified - Green",
  "Caution - Yellow",
  "Under Review - Blue",
  "Unverified - Gray",
];

type TabKey = "basic" | "html" | "seo" | "images" | "alerts" | "faqs";

export const AppEditor: React.FC<AppEditorProps> = ({
  initialApp,
  siteUrl,
  onBack,
  onSave,
}) => {
  const existingId = initialApp?.id ?? null;
  const [activeTab, setActiveTab] = useState<TabKey>("basic");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [htmlMode, setHtmlMode] = useState<"edit" | "preview">("edit");
  const [showAdvancedBanners, setShowAdvancedBanners] = useState(
    Boolean(initialApp?.extra_banners_html)
  );
  const [newImgUrl, setNewImgUrl] = useState("");
  const [newImgCaption, setNewImgCaption] = useState("");

  const htmlTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const iconFileRef = useRef<HTMLInputElement | null>(null);
  const ogFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    is_live: initialApp?.is_live ?? true,
    name: initialApp?.name ?? "",
    slug: initialApp?.slug ?? "",
    icon_url: initialApp?.icon_url ?? "",
    youtube_url: initialApp?.youtube_url ?? "",
    download_url: initialApp?.download_url ?? "",
    categories: safeJsonParse<string[]>(initialApp?.categories, ["All apps"]),
    custom_categories: initialApp?.custom_categories ?? "",
    app_status: initialApp?.app_status ?? "Verified - Green",
    sort_order: initialApp?.sort_order ?? 0,
    rating: initialApp?.rating ?? "4.8",
    version: initialApp?.version ?? "v1.0.0",
    file_size: initialApp?.file_size ?? "45 MB",
    developer: initialApp?.developer ?? "Official",
    badge_new: initialApp?.badge_new ?? false,
    badge_hot: initialApp?.badge_hot ?? false,
    coming_soon: initialApp?.coming_soon ?? false,
    description_html: initialApp?.description_html ?? "",
    extra_banners_html: initialApp?.extra_banners_html ?? "",
    seo_title: initialApp?.seo_title ?? "",
    seo_description: initialApp?.seo_description ?? "",
    seo_keywords: initialApp?.seo_keywords ?? "",
    canonical_url: initialApp?.canonical_url ?? "",
    target_region: initialApp?.target_region ?? "Global",
    og_image_url: initialApp?.og_image_url ?? "",
    gallery_images: safeJsonParse<GalleryImage[]>(initialApp?.gallery_images, []),
    alert_danger: initialApp?.alert_danger ?? "",
    alert_warning: initialApp?.alert_warning ?? "",
    alert_tip: initialApp?.alert_tip ?? "",
    faqs: safeJsonParse<FaqItem[]>(initialApp?.faqs, []),
  });

  const computedSlug = form.slug.trim() ? slugify(form.slug) : slugify(form.name || "slug-name");
  const displayOrigin = siteUrl || window.location.origin;
  const fullAppUrl = `${displayOrigin}/app/${computedSlug}`;

  const toggleCategory = (cat: string) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const handleClean = () => {
    setForm((prev) => ({
      ...prev,
      name: prev.name.trim(),
      slug: prev.slug ? slugify(prev.slug) : slugify(prev.name),
      description_html: cleanHtmlString(prev.description_html),
      extra_banners_html: cleanHtmlString(prev.extra_banners_html),
    }));
  };

  const insertHtmlSnippet = (snippet: string) => {
    const el = htmlTextareaRef.current;
    if (!el) {
      setForm((prev) => ({
        ...prev,
        description_html: `${prev.description_html}
${snippet}`.trim(),
      }));
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = form.description_html;
    const next = val.slice(0, start) + snippet + val.slice(end);
    setForm((prev) => ({ ...prev, description_html: next }));
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  const applyAiStructure = () => {
    const appName = form.name || "This App";
    const template = `<h2>About ${appName} (${form.version || "Latest Version"})</h2>
<p>${appName} by ${form.developer || "Official"} offers a streamlined Android experience (${form.file_size || "45 MB"}) designed for smooth performance and verified updates.</p>

<h3>Key Features &amp; Highlights</h3>
<ul>
  <li><strong>Verified Build:</strong> Checked package details and latest ${form.version || "v1.0"} changelog.</li>
  <li><strong>Fast Performance:</strong> Lightweight ${form.file_size || "45 MB"} download size for Android smartphones.</li>
  <li><strong>Regular Updates:</strong> Tracked directly on YonoRummyOne for transparency.</li>
</ul>

<h3>How to Download &amp; Install</h3>
<p>Tap the encrypted download gateway button above, wait for the APK/Store page to open, and follow the on-screen Android installation instructions.</p>`;
    setForm((prev) => ({
      ...prev,
      description_html: prev.description_html.trim()
        ? `${prev.description_html}

${template}`
        : template,
    }));
  };

  const autoFillSeo = () => {
    const name = form.name.trim() || "App";
    const plainDesc = stripHtml(form.description_html);
    const defaultTitle = `${name} ${form.version} Download — Verified APK`.slice(0, 58);
    const defaultDesc = (
      plainDesc ||
      `Download ${name} (${form.version}, ${form.file_size}) by ${form.developer}. Check verified status, features, video review, alerts & FAQs on YonoRummyOne.`
    ).slice(0, 155);
    const defaultKeywords = [
      name,
      `${name} download`,
      `${name} ${form.version}`,
      ...form.categories,
      form.developer,
    ]
      .filter(Boolean)
      .join(", ");

    setForm((prev) => ({
      ...prev,
      seo_title: prev.seo_title.trim() || defaultTitle,
      seo_description: prev.seo_description.trim() || defaultDesc,
      seo_keywords: prev.seo_keywords.trim() || defaultKeywords,
      canonical_url: prev.canonical_url.trim() || fullAppUrl,
      og_image_url: prev.og_image_url.trim() || prev.icon_url,
    }));
  };

  const autoFillTenFaqs = () => {
    const appName = form.name.trim() || "this app";
    const ver = form.version.trim() || "the latest version";
    const size = form.file_size.trim() || "compact";
    const dev = form.developer.trim() || "the official developer";
    const statusText = form.app_status.split(" - ")[0] || "Verified";

    const generated: FaqItem[] = [
      {
        question: `How do I download ${appName} (${ver}) on Android?`,
        answer: `Tap the <strong>Download ${appName}</strong> button on this page. Our encrypted gateway safely opens the verified target link so you can download the ${size} package directly on your Android smartphone.`,
      },
      {
        question: `Is ${appName} ${ver} verified and safe to install?`,
        answer: `This listing is currently marked <strong>${statusText}</strong> by our editorial team. Always review the alert boxes on this page and install only from trusted sources.`,
      },
      {
        question: `What is the latest version and file size of ${appName}?`,
        answer: `The latest tracked release is <strong>${ver}</strong> with an approximate file size of <strong>${size}</strong>, published by <strong>${dev}</strong>.`,
      },
      {
        question: `Does ${appName} work smoothly on low-storage Android phones?`,
        answer: `Yes, at <strong>${size}</strong>, ${appName} is lightweight enough for most Android devices running Android 7.0 or higher with at least 200 MB of free storage.`,
      },
      {
        question: `How do I update ${appName} to the newest version?`,
        answer: `Bookmark this page on YonoRummyOne. Whenever a newer release arrives after ${ver}, download the updated package and install it over your existing app without losing local settings.`,
      },
      {
        question: `Why does the download button use an AES-256 Encrypted Gateway?`,
        answer: `The <strong>AES-256 Encrypted Gateway</strong> protects target download links from unauthorized scraping and broken redirects, ensuring visitors always reach the active link.`,
      },
      {
        question: `Is there a video review or walkthrough for ${appName}?`,
        answer: `Yes, whenever a video link is added for ${appName}, you can watch the embedded walkthrough right on this page before downloading.`,
      },
      {
        question: `What should I do if the ${appName} download link is not working?`,
        answer: `Use the <strong>Report Issue</strong> page in the top menu or footer to flag a broken link or outdated version. Our admin team reviews reports and updates the listing promptly.`,
      },
      {
        question: `Can I install ${appName} if "Install from unknown sources" appears?`,
        answer: `On Android, go to <strong>Settings &rarr; Apps &rarr; Special app access &rarr; Install unknown apps</strong>, allow your browser (such as Chrome), and then tap the downloaded APK file to complete installation.`,
      },
      {
        question: `Does YonoRummyOne host or operate ${appName} directly?`,
        answer: `No. <strong>YonoRummyOne</strong> is an independent app directory and news portal that tracks version updates, screenshots, alerts, and official links by ${dev}.`,
      },
    ];

    setForm((prev) => ({ ...prev, faqs: generated }));
  };

  const handleUploadImage = async (
    file: File | undefined,
    target: "icon" | "og" | "gallery"
  ) => {
    if (!file) return;
    try {
      const dataUrl =
        target === "icon"
          ? await compressImageToWebP(file, 120, 120, 0.88)
          : await compressImageToWebP(file, 1200, 900, 0.82);

      if (target === "icon") setForm((p) => ({ ...p, icon_url: dataUrl }));
      if (target === "og") setForm((p) => ({ ...p, og_image_url: dataUrl }));
      if (target === "gallery") {
        setForm((p) => ({
          ...p,
          gallery_images: [
            ...p.gallery_images,
            { url: dataUrl, caption: file.name.replace(/\.[^.]+$/, "") },
          ],
        }));
      }
    } catch (err: any) {
      setError(err.message || "Image upload failed");
    }
  };

  const handleSubmit = async () => {
    setError("");
    if (!form.name.trim() || !form.version.trim() || !form.file_size.trim() || !form.developer.trim()) {
      setError("Basic tab mein App Name, Version, File Size, aur Developer bharna zaroori hai.");
      setActiveTab("basic");
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          slug: form.slug.trim() ? slugify(form.slug) : slugify(form.name),
          categories: JSON.stringify(form.categories),
          gallery_images: JSON.stringify(form.gallery_images),
          faqs: JSON.stringify(form.faqs),
        },
        existingId
      );
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: "basic", label: "Basic" },
    { key: "html", label: "HTML" },
    { key: "seo", label: "SEO" },
    { key: "images", label: `Images (${form.gallery_images.length})` },
    { key: "alerts", label: "Alerts" },
    { key: "faqs", label: `FAQs (${form.faqs.length})` },
  ];

  const serpTitle = form.seo_title || `${form.name || "App Name"} ${form.version} — YonoRummyOne`;
  const serpDesc =
    form.seo_description ||
    stripHtml(form.description_html).slice(0, 155) ||
    "Add an SEO Meta Description to control how this app appears on Google Search results.";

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
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
                {form.name || (existingId ? "Edit App Item" : "New App / Item")}
              </h1>
              <div className="truncate font-mono text-[11px] text-emerald-400">
                /app/{computedSlug}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClean}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Eraser className="h-3.5 w-3.5" /> Clean
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow shadow-emerald-950/60 hover:bg-emerald-500 disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />{" "}
              {saving ? "Uploading..." : "Upload & Publish"}
            </button>
          </div>
        </div>

        {/* 6 Main Navigation Tabs */}
        <div className="mx-auto mt-3 flex max-w-5xl gap-1.5 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeTab === t.key
                  ? "bg-emerald-600 text-white shadow"
                  : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-3 pt-5 sm:px-5">
        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* ==================== TAB 1: BASIC ==================== */}
        {activeTab === "basic" && (
          <div className="space-y-5">
            {/* Live Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <div>
                <div className="text-sm font-bold text-white">Live on Public Website</div>
                <div className="text-xs text-slate-400">
                  Visible in public catalog, search &amp; sitemaps
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, is_live: !p.is_live }))}
                className={`relative h-7 w-12 rounded-full transition ${
                  form.is_live ? "bg-emerald-500" : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    form.is_live ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            <div className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-2 sm:p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  App Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Yono Rummy Pro"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Slug (auto-generated if empty)
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder={slugify(form.name || "yono-rummy-pro")}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-emerald-300"
                />
              </div>

              {/* Icon URL + Upload + 120x120 Preview */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  App Icon URL (120 x 120 px — Auto-compressed WebP)
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
                    {form.icon_url ? (
                      <img
                        src={form.icon_url}
                        alt="App Icon"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-slate-500">120x120</span>
                    )}
                  </div>
                  <div className="flex flex-1 gap-2">
                    <input
                      value={form.icon_url}
                      onChange={(e) => setForm((p) => ({ ...p, icon_url: e.target.value }))}
                      placeholder="https://... or upload from phone"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                    />
                    <input
                      ref={iconFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e.target.files?.[0], "icon")}
                    />
                    <button
                      type="button"
                      onClick={() => iconFileRef.current?.click()}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-300"
                    >
                      <Upload className="h-4 w-4" /> Upload
                    </button>
                  </div>
                </div>
              </div>

              {/* YouTube Video URL */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  YouTube Video URL (optional — Embedded on App Page)
                </label>
                <input
                  value={form.youtube_url}
                  onChange={(e) => setForm((p) => ({ ...p, youtube_url: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              {/* Download / Target Destination URL + Test + AES-256 note */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Download / Target Destination URL (External APK / Store Link)
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.download_url}
                    onChange={(e) => setForm((p) => ({ ...p, download_url: e.target.value }))}
                    placeholder="https://official-link.com/app.apk"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (form.download_url) window.open(form.download_url, "_blank", "noopener");
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Test
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <Lock className="h-3.5 w-3.5" />
                  Secured with server-side AES-256-GCM encryption on save. Raw URL stays hidden from public listings.
                </div>
              </div>

              {/* Categories Checkboxes */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Assign Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_CATEGORIES.map((cat) => {
                    const checked = form.categories.includes(cat);
                    return (
                      <label
                        key={cat}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          checked
                            ? "border-emerald-500 bg-emerald-950/50 text-emerald-200"
                            : "border-slate-700 bg-slate-950 text-slate-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(cat)}
                          className="accent-emerald-500"
                        />
                        {cat}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Custom Extra Categories (comma separated)
                </label>
                <input
                  value={form.custom_categories}
                  onChange={(e) => setForm((p) => ({ ...p, custom_categories: e.target.value }))}
                  placeholder="e.g. Top Rated, Fast UPI, New 2027"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  App Status
                </label>
                <select
                  value={form.app_status}
                  onChange={(e) => setForm((p) => ({ ...p, app_status: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Sort Order #
                </label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm((p) => ({ ...p, sort_order: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  AI Training Benchmark Rating (out of 5.0)
                </label>
                <input
                  value={form.rating}
                  onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))}
                  placeholder="4.8"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Displayed on app cards, detail page &amp; Google Rich Snippet star schema.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Version *
                </label>
                <input
                  required
                  value={form.version}
                  onChange={(e) => setForm((p) => ({ ...p, version: e.target.value }))}
                  placeholder="v2.5.0"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  File Size *
                </label>
                <input
                  required
                  value={form.file_size}
                  onChange={(e) => setForm((p) => ({ ...p, file_size: e.target.value }))}
                  placeholder="52 MB"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Developer *
                </label>
                <input
                  required
                  value={form.developer}
                  onChange={(e) => setForm((p) => ({ ...p, developer: e.target.value }))}
                  placeholder="Official Studio"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            {/* Badge & Status Toggles */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              {[
                {
                  key: "badge_new" as const,
                  title: "New Release Badge",
                  desc: "Show glowing NEW tag on app icon",
                  activeColor: "bg-cyan-500",
                },
                {
                  key: "badge_hot" as const,
                  title: "Hot App Badge",
                  desc: "Show vibrant red HOT tag on popular app",
                  activeColor: "bg-red-500",
                },
                {
                  key: "coming_soon" as const,
                  title: "Coming Soon Status",
                  desc: "Prevent gateway triggers on frontend",
                  activeColor: "bg-amber-500",
                },
              ].map((t) => (
                <div
                  key={t.key}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{t.title}</div>
                    <div className="text-xs text-slate-400">{t.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, [t.key]: !p[t.key] }))}
                    className={`relative h-6 w-11 rounded-full transition ${
                      form[t.key] ? t.activeColor : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                        form[t.key] ? "left-5" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: HTML ==================== */}
        {activeTab === "html" && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Primary Gateway Access Link (Target URL to secure &amp; encrypt on save)
              </label>
              <input
                value={form.download_url}
                onChange={(e) => setForm((p) => ({ ...p, download_url: e.target.value }))}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              />
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Full App Description &amp; Review HTML
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Use H2/H3 headings only (H1 is auto-reserved for App Name for SEO).
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHtmlMode("edit")}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                      htmlMode === "edit"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" /> Edit HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => setHtmlMode("preview")}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                      htmlMode === "preview"
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={applyAiStructure}
                    className="flex items-center gap-1 rounded-lg border border-purple-500/40 bg-purple-950/50 px-3 py-1.5 text-xs font-bold text-purple-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> AI Structure
                  </button>
                </div>
              </div>

              {htmlMode === "edit" ? (
                <>
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {[
                      { label: "+ H2 Heading", code: "
<h2>Section Heading</h2>
" },
                      { label: "+ H3 Subhead", code: "
<h3>Subheading</h3>
" },
                      { label: "+ Paragraph", code: "
<p>Write paragraph text here...</p>
" },
                      { label: "+ Bold", code: "<strong>Bold Text</strong>" },
                      {
                        label: "+ Bullet List",
                        code: "
<ul>
  <li>Point 1</li>
  <li>Point 2</li>
</ul>
",
                      },
                      {
                        label: "+ Link",
                        code: '<a href="https://example.com" target="_blank" rel="noopener">Link Text</a>',
                      },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => insertHtmlSnippet(btn.code)}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    ref={htmlTextareaRef}
                    rows={12}
                    value={form.description_html}
                    onChange={(e) => setForm((p) => ({ ...p, description_html: e.target.value }))}
                    placeholder="<h2>Overview</h2><p>Write complete app details and review...</p>"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Tip: Keep one H1 per page (auto-set) and structure body with H2 &amp; H3.</span>
                    <span>{form.description_html.length} chars</span>
                  </div>
                </>
              ) : (
                <div
                  className="prose-dark min-h-[240px] rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm"
                  dangerouslySetInnerHTML={{
                    __html: form.description_html || "<p>No HTML content yet.</p>",
                  }}
                />
              )}
            </div>

            {/* Collapsible Optional Section */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900">
              <button
                type="button"
                onClick={() => setShowAdvancedBanners(!showAdvancedBanners)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-bold text-slate-200"
              >
                <span>Advanced Extra Banners &amp; Legacy Feature Lists (Optional)</span>
                {showAdvancedBanners ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
              {showAdvancedBanners && (
                <div className="border-t border-slate-800 p-4">
                  <textarea
                    rows={5}
                    value={form.extra_banners_html}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, extra_banners_html: e.target.value }))
                    }
                    placeholder="Optional promo banner HTML or legacy feature bullet list..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-100"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: SEO ==================== */}
        {activeTab === "seo" && (
          <div className="space-y-5">
            {/* Live Google SERP Simulator Preview */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <Search className="h-4 w-4" /> Live Google SERP Simulator Preview
                </div>
                <button
                  type="button"
                  onClick={autoFillSeo}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Auto-Fill Empty Fields
                </button>
              </div>

              <div className="rounded-xl border border-slate-700 bg-white p-4 text-slate-900">
                <div className="truncate text-xs text-slate-600">
                  {form.canonical_url || fullAppUrl}
                </div>
                <div className="mt-0.5 text-lg font-medium leading-snug text-[#1a0dab]">
                  {serpTitle}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-amber-600">
                    ★★★★★ Rating: {form.rating || "4.8"}
                  </span>
                  <span>• Free</span>
                  <span>• Android</span>
                  <span>• {form.categories[0] || "App"}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-700">
                  {serpDesc}
                </p>
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Meta Title Tag (max 58 chars recommended)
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
                  onChange={(e) => setForm((p) => ({ ...p, seo_title: e.target.value }))}
                  placeholder="Yono Rummy Pro v2.5 Download — Verified APK"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Description Tag (max 155 chars recommended)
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
                  onChange={(e) => setForm((p) => ({ ...p, seo_description: e.target.value }))}
                  placeholder="Concise description optimized for Google Search CTR..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  SEO Meta Keywords (comma separated)
                </label>
                <input
                  value={form.seo_keywords}
                  onChange={(e) => setForm((p) => ({ ...p, seo_keywords: e.target.value }))}
                  placeholder="yono rummy, rummy apk, verified app directory"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Canonical URL
                  </label>
                  <input
                    value={form.canonical_url}
                    onChange={(e) => setForm((p) => ({ ...p, canonical_url: e.target.value }))}
                    placeholder={fullAppUrl}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Target Audience Region
                  </label>
                  <input
                    value={form.target_region}
                    onChange={(e) => setForm((p) => ({ ...p, target_region: e.target.value }))}
                    placeholder="Global / India"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  OpenGraph OG Image URL (Social Sharing Thumbnail)
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.og_image_url}
                    onChange={(e) => setForm((p) => ({ ...p, og_image_url: e.target.value }))}
                    placeholder="https://... or upload thumbnail"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                  />
                  <input
                    ref={ogFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImage(e.target.files?.[0], "og")}
                  />
                  <button
                    type="button"
                    onClick={() => ogFileRef.current?.click()}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-300"
                  >
                    <Upload className="h-4 w-4" /> Upload
                  </button>
                </div>
                {form.og_image_url && (
                  <img
                    src={form.og_image_url}
                    alt="OG Preview"
                    className="mt-3 max-h-36 rounded-xl border border-slate-700 object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: IMAGES ==================== */}
        {activeTab === "images" && (
          <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-emerald-400" />
              <div>
                <h2 className="text-sm font-bold text-white">App Screenshots &amp; Media Gallery</h2>
                <p className="text-xs text-slate-400">
                  Add screenshot URLs or upload directly from phone (auto-compressed WebP).
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <input
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                placeholder="Screenshot Image URL"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                value={newImgCaption}
                onChange={(e) => setNewImgCaption(e.target.value)}
                placeholder="Caption (e.g. Home Lobby)"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!newImgUrl.trim()) return;
                    setForm((p) => ({
                      ...p,
                      gallery_images: [
                        ...p.gallery_images,
                        { url: newImgUrl.trim(), caption: newImgCaption.trim() },
                      ],
                    }));
                    setNewImgUrl("");
                    setNewImgCaption("");
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Add URL
                </button>
                <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadImage(e.target.files?.[0], "gallery")}
                />
                <button
                  type="button"
                  onClick={() => galleryFileRef.current?.click()}
                  className="flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs font-bold text-emerald-300"
                >
                  <Upload className="h-4 w-4" /> Phone
                </button>
              </div>
            </div>

            {form.gallery_images.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-xs text-slate-500">
                No screenshots added yet.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {form.gallery_images.map((img, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
                  >
                    <img
                      src={img.url}
                      alt={img.caption || `Screenshot ${idx + 1}`}
                      className="h-40 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <span className="truncate text-xs text-slate-300">
                        {img.caption || `Image #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            gallery_images: p.gallery_images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded bg-red-950/60 p-1.5 text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 5: ALERTS ==================== */}
        {activeTab === "alerts" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 text-xs text-slate-300">
              <ShieldCheck className="mr-1.5 inline h-4 w-4 text-emerald-400" />
              Configure Markdown system notifications displayed in full-width alert cards on the app download page (supports **bold**, *italic*, and [links](https://...)).
            </div>

            {[
              {
                key: "alert_danger" as const,
                title: "Danger / Security Alert Box (Markdown)",
                icon: <AlertOctagon className="h-4 w-4 text-red-400" />,
                boxCls: "border-red-500/30 bg-red-950/20",
                previewCls: "border-red-500/40 bg-red-950/50 text-red-200",
              },
              {
                key: "alert_warning" as const,
                title: "Warning / Caution Alert Box (Markdown)",
                icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
                boxCls: "border-amber-500/30 bg-amber-950/20",
                previewCls: "border-amber-500/40 bg-amber-950/50 text-amber-200",
              },
              {
                key: "alert_tip" as const,
                title: "Tip / Recommendation Alert Box (Markdown)",
                icon: <Lightbulb className="h-4 w-4 text-emerald-400" />,
                boxCls: "border-emerald-500/30 bg-emerald-950/20",
                previewCls: "border-emerald-500/40 bg-emerald-950/50 text-emerald-200",
              },
            ].map((a) => (
              <div key={a.key} className={`rounded-2xl border p-4 ${a.boxCls}`}>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
                  {a.icon} {a.title}
                </label>
                <textarea
                  rows={3}
                  value={form[a.key]}
                  onChange={(e) => setForm((p) => ({ ...p, [a.key]: e.target.value }))}
                  placeholder="Leave blank to hide this card on the public app page..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white"
                />
                {form[a.key].trim() && (
                  <div
                    className={`mt-2.5 rounded-xl border px-3 py-2 text-xs ${a.previewCls}`}
                    dangerouslySetInnerHTML={{ __html: renderAlertMarkdown(form[a.key]) }}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* ==================== TAB 6: FAQs ==================== */}
        {activeTab === "faqs" && (
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-400" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-white">Interactive FAQ System</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        form.faqs.length >= 8
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {form.faqs.length} / 10 Recommended
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Add 8&ndash;10 FAQs for Google FAQPage JSON-LD Rich Snippets &amp; higher SEO ranking.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={autoFillTenFaqs}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-950/50 px-3.5 py-2 text-xs font-bold text-purple-300 hover:bg-purple-900/50"
                >
                  <Sparkles className="h-4 w-4" /> Auto-Fill 10 SEO FAQs
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      faqs: [...p.faqs, { question: "", answer: "" }],
                    }))
                  }
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Plus className="h-4 w-4" /> Add FAQ Item
                </button>
              </div>
            </div>

            {form.faqs.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-xs text-slate-400">
                No FAQs yet. Tap <strong>Auto-Fill 10 SEO FAQs</strong> to generate 10 ready-made SEO FAQs in 1 click, or tap <strong>Add FAQ Item</strong>.
              </div>
            )}

            <div className="space-y-3">
              {form.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400">FAQ #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          faqs: p.faqs.filter((_, i) => i !== idx),
                        }))
                      }
                      className="flex items-center gap-1 rounded-lg bg-red-950/60 px-2.5 py-1 text-xs font-semibold text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                  <input
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...form.faqs];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setForm((p) => ({ ...p, faqs: next }));
                    }}
                    placeholder="Question (e.g. Is this APK verified?)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                  <textarea
                    rows={3}
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...form.faqs];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setForm((p) => ({ ...p, faqs: next }));
                    }}
                    placeholder="Answer (HTML supported, e.g. <strong>Yes</strong>, version verified...)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Upload & Publish Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 px-3 py-3 backdrop-blur sm:px-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <span
                className={`h-2 w-2 rounded-full ${
                  form.is_live ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {form.is_live ? "Live on Public Website" : "Hidden Draft Mode"}
            </div>
            <div className="truncate font-mono text-[11px] text-slate-400">
              /app/{computedSlug} • {form.faqs.length} FAQs
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/60 hover:bg-emerald-500 disabled:opacity-50 sm:px-5 sm:text-sm"
          >
            <UploadCloud className="h-4 w-4" />
            {saving
              ? "Uploading..."
              : existingId
              ? "Upload & Update App"
              : "Upload & Publish App to Live Website"}
          </button>
        </div>
      </div>
    </div>
  );
};
