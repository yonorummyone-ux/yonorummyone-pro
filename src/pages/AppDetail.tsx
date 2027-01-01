import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  ShieldCheck,
  Star,
  Flame,
  Clock,
  Lock,
  AlertOctagon,
  AlertTriangle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import type { AppItem, FaqItem, GalleryImage } from "../lib/types";
import {
  extractYouTubeEmbedUrl,
  renderAlertMarkdown,
  safeJsonParse,
  stripHtml,
} from "../lib/helpers";
import { applySeo } from "../lib/seo";

interface AppDetailProps {
  slug: string;
  navigate: (to: string) => void;
}

export const AppDetail: React.FC<AppDetailProps> = ({ slug, navigate }) => {
  const [app, setApp] = useState<AppItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [gatewayBusy, setGatewayBusy] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getAppBySlug(slug)
      .then((res) => {
        const a = res.app;
        setApp(a);
        const faqs = safeJsonParse<FaqItem[]>(a.faqs, []);
        const cats = safeJsonParse<string[]>(a.categories, ["Application"]);

        // Inject full Google SEO Meta + SoftwareApplication + FAQPage JSON-LD Schema
        const schemas: Record<string, unknown>[] = [
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: a.name,
            operatingSystem: "Android",
            applicationCategory: cats[0] || "GameApplication",
            softwareVersion: a.version,
            fileSize: a.file_size,
            author: { "@type": "Organization", name: a.developer },
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: a.rating || "4.8",
              ratingCount: Math.max(25, (a.downloads_count || 0) + 25),
            },
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          },
        ];
        if (faqs.length > 0) {
          schemas.push({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: stripHtml(f.answer) },
            })),
          });
        }
        applySeo({
          title: a.seo_title || `${a.name} ${a.version} Download — YonoRummyOne`,
          description:
            a.seo_description ||
            stripHtml(a.description_html).slice(0, 155) ||
            `Download ${a.name} ${a.version} (${a.file_size}) by ${a.developer}.`,
          keywords: a.seo_keywords,
          canonical: a.canonical_url || `${window.location.origin}/app/${a.slug}`,
          ogImage: a.og_image_url || a.icon_url,
          jsonLd: schemas,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleGatewayDownload = async () => {
    if (!app || app.coming_soon) return;
    setGatewayBusy(true);
    try {
      const res = await api.triggerGateway(app.slug);
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      alert(err.message || "Download link unavailable");
    } finally {
      setGatewayBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-400">
        Loading app details...
      </main>
    );
  }

  if (error || !app) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-white">App Not Found</h1>
        <p className="mt-2 text-xs text-slate-400">{error}</p>
        <button
          onClick={() => navigate("/")}
          className="mt-5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
        >
          Back to Catalog
        </button>
      </main>
    );
  }

  const embedUrl = extractYouTubeEmbedUrl(app.youtube_url);
  const images = safeJsonParse<GalleryImage[]>(app.gallery_images, []);
  const faqs = safeJsonParse<FaqItem[]>(app.faqs, []);
  const cats = safeJsonParse<string[]>(app.categories, []);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to All Apps
      </button>

      {/* Hero App Header Card */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0">
            {app.icon_url ? (
              <img
                src={app.icon_url}
                alt={app.name}
                className="h-24 w-24 rounded-2xl border border-slate-700 object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-emerald-700 text-2xl font-black text-white">
                {app.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            {app.badge_new && (
              <span className="absolute -left-2 -top-2 rounded-md bg-cyan-500 px-2 py-0.5 text-[10px] font-black text-slate-950">
                NEW
              </span>
            )}
            {app.badge_hot && (
              <span className="absolute -bottom-2 -right-2 flex items-center gap-0.5 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                <Flame className="h-3 w-3" /> HOT
              </span>
            )}
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">{app.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> {app.app_status.split(" - ")[0]}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Developer: <strong className="text-slate-200">{app.developer}</strong> • Region:{" "}
              {app.target_region || "Global"}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-950 p-3 text-center text-xs">
              <div>
                <div className="text-slate-500">Benchmark</div>
                <div className="mt-0.5 flex items-center justify-center gap-1 font-bold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {app.rating} / 5.0
                </div>
              </div>
              <div>
                <div className="text-slate-500">Version</div>
                <div className="mt-0.5 font-bold text-white">{app.version}</div>
              </div>
              <div>
                <div className="text-slate-500">File Size</div>
                <div className="mt-0.5 font-bold text-white">{app.file_size}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Encrypted Download Gateway Button */}
        <div className="mt-5">
          {app.coming_soon ? (
            <button
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/40 py-3.5 text-sm font-bold text-amber-300"
            >
              <Clock className="h-4 w-4" /> Coming Soon — Download Locked
            </button>
          ) : (
            <button
              onClick={handleGatewayDownload}
              disabled={gatewayBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 active:scale-[0.99]"
            >
              <Download className="h-4 w-4" />
              {gatewayBusy ? "Unlocking Encrypted Gateway..." : `Download ${app.name} (${app.file_size})`}
            </button>
          )}
          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Lock className="h-3 w-3 text-emerald-400" /> AES-256 Encrypted Gateway Link
          </div>
        </div>

        {cats.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <span
                key={c}
                className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] text-slate-300"
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Full-Width Markdown Alert Cards */}
      {app.alert_danger && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div dangerouslySetInnerHTML={{ __html: renderAlertMarkdown(app.alert_danger) }} />
        </div>
      )}
      {app.alert_warning && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/40 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div dangerouslySetInnerHTML={{ __html: renderAlertMarkdown(app.alert_warning) }} />
        </div>
      )}
      {app.alert_tip && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div dangerouslySetInnerHTML={{ __html: renderAlertMarkdown(app.alert_tip) }} />
        </div>
      )}

      {/* YouTube Video Embed */}
      {embedUrl && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <PlayCircle className="h-5 w-5 text-red-400" /> Video Walkthrough &amp; Review
          </div>
          <div className="aspect-video overflow-hidden rounded-xl border border-slate-800 bg-black">
            <iframe
              src={embedUrl}
              title={`${app.name} Video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {/* App Screenshots Gallery */}
      {images.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <h2 className="mb-3 text-sm font-bold text-white">Screenshots &amp; Preview</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {images.map((img, idx) => (
              <div
                key={idx}
                onClick={() => setLightboxImg(img.url)}
                className="w-52 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-700 bg-slate-950"
              >
                <img
                  src={img.url}
                  alt={img.caption || `Screenshot ${idx + 1}`}
                  className="h-44 w-full object-cover"
                />
                {img.caption && (
                  <div className="truncate px-2.5 py-1.5 text-[11px] text-slate-300">
                    {img.caption}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rich HTML Description & Review */}
      {app.description_html && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div
            className="prose-dark text-sm"
            dangerouslySetInnerHTML={{ __html: app.description_html }}
          />
        </section>
      )}

      {/* Extra Banners / Legacy Feature Lists */}
      {app.extra_banners_html && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div
            className="prose-dark text-sm"
            dangerouslySetInnerHTML={{ __html: app.extra_banners_html }}
          />
        </section>
      )}

      {/* Interactive FAQs Accordion */}
      {faqs.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-3 text-base font-extrabold text-white">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-white"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                  {isOpen && (
                    <div
                      className="prose-dark border-t border-slate-800 px-4 py-3 text-xs leading-relaxed text-slate-300"
                      dangerouslySetInnerHTML={{ __html: faq.answer }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-white">
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImg}
            alt="Full Preview"
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </main>
  );
};
