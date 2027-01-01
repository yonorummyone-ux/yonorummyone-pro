import type { Handler } from "@netlify/functions";
import { neon } from "@neondatabase/serverless";
import crypto from "crypto";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

function jsonResponse(statusCode: number, data: unknown) {
  return { statusCode, headers, body: JSON.stringify(data) };
}

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || "Admin@1234";
}

function getMasterKey(): Buffer {
  return crypto
    .createHash("sha256")
    .update(`${getAdminPassword()}::${process.env.DATABASE_URL || "yro-aes256-key"}`)
    .digest();
}

// AES-256-GCM Encryption for Download Gateway URLs
function encryptGatewayUrl(plainUrl: string): string {
  if (!plainUrl) return "";
  const key = getMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainUrl, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

function decryptGatewayUrl(packed: string): string {
  if (!packed) return "";
  const parts = packed.split(".");
  if (parts.length !== 3) return "";
  try {
    const key = getMasterKey();
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const data = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

function createToken() {
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getMasterKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(authHeader?: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getMasterKey()).update(payload).digest("base64url");
  if (sig !== expected) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return parsed.role === "admin" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `item-${Date.now()}`;
}

function sanitizePublicApp(row: any) {
  const copy = { ...row };
  // Keep raw download_url masked from public listing; unlocked via gateway endpoint
  copy.has_gateway = Boolean(row.encrypted_gateway_url || row.download_url);
  delete copy.download_url;
  delete copy.encrypted_gateway_url;
  return copy;
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  const rawPath = event.path || "/";
  const route =
    rawPath
      .replace(/^\/\.netlify\/functions\/api/, "")
      .replace(/^\/api/, "") || "/";
  const method = event.httpMethod;

  if (route === "/healthz" && method === "GET") {
    return jsonResponse(200, { ok: true, dbConfigured: Boolean(process.env.DATABASE_URL) });
  }

  if (route === "/auth/login" && method === "POST") {
    try {
      const body = JSON.parse(event.body || "{}");
      if (String(body.password || "") === getAdminPassword()) {
        return jsonResponse(200, { ok: true, token: createToken() });
      }
      return jsonResponse(401, { error: "Invalid admin password" });
    } catch {
      return jsonResponse(400, { error: "Invalid JSON body" });
    }
  }

  if (route === "/auth/verify" && method === "GET") {
    const valid = verifyToken(event.headers.authorization || event.headers.Authorization);
    return jsonResponse(valid ? 200 : 401, { authenticated: valid });
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return jsonResponse(500, {
      error: "DATABASE_URL not set. Add it in Netlify Environment Variables and redeploy.",
    });
  }

  const sql = neon(dbUrl);
  const isAdmin = verifyToken(event.headers.authorization || event.headers.Authorization);

  try {
    // --- DYNAMIC SITEMAP.XML FOR GOOGLE SEO ---
    if (route === "/sitemap.xml" && method === "GET") {
      const proto = event.headers["x-forwarded-proto"] || "https";
      const host = event.headers.host || "example.netlify.app";
      const baseUrl = `${proto}://${host}`;
      const [liveApps, liveNews] = await Promise.all([
        sql`SELECT slug, updated_at FROM apps WHERE is_live = TRUE ORDER BY sort_order ASC, id DESC`,
        sql`SELECT slug, updated_at FROM news WHERE status = 'live' ORDER BY updated_at DESC`,
      ]);
      const urls = [
        `<url><loc>${baseUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        `<url><loc>${baseUrl}/news</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`,
        `<url><loc>${baseUrl}/info</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>`,
        ...liveApps.map(
          (a: any) =>
            `<url><loc>${baseUrl}/app/${a.slug}</loc><lastmod>${new Date(
              a.updated_at || Date.now()
            ).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`
        ),
        ...liveNews.map(
          (n: any) =>
            `<url><loc>${baseUrl}/news/${n.slug}</loc><lastmod>${new Date(
              n.updated_at || Date.now()
            ).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
        ),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join(
        "
"
      )}
</urlset>`;
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/xml; charset=utf-8" },
        body: xml,
      };
    }

    // --- APPS ---
    if (route === "/apps" && method === "GET") {
      const includeAll = event.queryStringParameters?.all === "1" && isAdmin;
      const rows = includeAll
        ? await sql`SELECT * FROM apps ORDER BY sort_order ASC, id DESC`
        : await sql`SELECT * FROM apps WHERE is_live = TRUE ORDER BY sort_order ASC, id DESC`;
      return jsonResponse(200, {
        apps: includeAll ? rows : rows.map(sanitizePublicApp),
      });
    }

    const appSlugMatch = route.match(/^\/apps\/slug\/([^/]+)$/);
    if (appSlugMatch && method === "GET") {
      const slug = decodeURIComponent(appSlugMatch[1]);
      const rows = await sql`SELECT * FROM apps WHERE slug = ${slug} AND is_live = TRUE LIMIT 1`;
      if (!rows.length) return jsonResponse(404, { error: "App not found" });
      return jsonResponse(200, { app: sanitizePublicApp(rows[0]) });
    }

    // Encrypted Gateway Trigger
    const gwMatch = route.match(/^\/gateway\/([^/]+)$/);
    if (gwMatch && method === "POST") {
      const slug = decodeURIComponent(gwMatch[1]);
      const rows = await sql`SELECT * FROM apps WHERE slug = ${slug} AND is_live = TRUE LIMIT 1`;
      if (!rows.length) return jsonResponse(404, { error: "App not found" });
      const app = rows[0];
      if (app.coming_soon) {
        return jsonResponse(403, { error: "This app is marked Coming Soon." });
      }
      const decrypted = app.encrypted_gateway_url
        ? decryptGatewayUrl(app.encrypted_gateway_url)
        : "";
      const targetUrl = decrypted || app.download_url;
      if (!targetUrl) return jsonResponse(404, { error: "Download link unavailable" });
      await sql`UPDATE apps SET downloads_count = downloads_count + 1 WHERE id = ${app.id}`;
      return jsonResponse(200, {
        url: targetUrl,
        encrypted: Boolean(app.encrypted_gateway_url),
      });
    }

    if (route === "/apps" && method === "POST") {
      if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
      const b = JSON.parse(event.body || "{}");
      if (!b.name || !b.version || !b.file_size || !b.developer) {
        return jsonResponse(400, {
          error: "App Name, Version, File Size, and Developer are required",
        });
      }
      const slug = b.slug ? slugify(b.slug) : slugify(b.name);
      const targetUrl = String(b.download_url || "").trim();
      const encrypted = targetUrl ? encryptGatewayUrl(targetUrl) : "";
      const catsStr = typeof b.categories === "string" ? b.categories : JSON.stringify(b.categories || ["All apps"]);
      const imgsStr = typeof b.gallery_images === "string" ? b.gallery_images : JSON.stringify(b.gallery_images || []);
      const faqsStr = typeof b.faqs === "string" ? b.faqs : JSON.stringify(b.faqs || []);

      const rows = await sql`
        INSERT INTO apps (
          is_live, name, slug, icon_url, youtube_url, download_url, encrypted_gateway_url,
          categories, custom_categories, app_status, sort_order, rating, version, file_size,
          developer, badge_new, badge_hot, coming_soon, description_html, extra_banners_html,
          seo_title, seo_description, seo_keywords, canonical_url, target_region, og_image_url,
          gallery_images, alert_danger, alert_warning, alert_tip, faqs
        ) VALUES (
          ${b.is_live !== false}, ${b.name}, ${slug}, ${b.icon_url || ""}, ${b.youtube_url || ""},
          ${targetUrl}, ${encrypted}, ${catsStr}, ${b.custom_categories || ""},
          ${b.app_status || "Verified - Green"}, ${Number(b.sort_order || 0)},
          ${String(b.rating || "4.8")}, ${b.version}, ${b.file_size}, ${b.developer},
          ${Boolean(b.badge_new)}, ${Boolean(b.badge_hot)}, ${Boolean(b.coming_soon)},
          ${b.description_html || ""}, ${b.extra_banners_html || ""},
          ${b.seo_title || ""}, ${b.seo_description || ""}, ${b.seo_keywords || ""},
          ${b.canonical_url || ""}, ${b.target_region || "Global"}, ${b.og_image_url || ""},
          ${imgsStr}, ${b.alert_danger || ""}, ${b.alert_warning || ""}, ${b.alert_tip || ""},
          ${faqsStr}
        )
        RETURNING *
      `;
      return jsonResponse(201, { app: rows[0] });
    }

    const appIdMatch = route.match(/^\/apps\/(\d+)$/);
    if (appIdMatch) {
      const id = Number(appIdMatch[1]);
      if (method === "PUT") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        const b = JSON.parse(event.body || "{}");
        const slug = b.slug ? slugify(b.slug) : slugify(b.name || `app-${id}`);
        const targetUrl = String(b.download_url || "").trim();
        const encrypted = targetUrl ? encryptGatewayUrl(targetUrl) : "";
        const catsStr = typeof b.categories === "string" ? b.categories : JSON.stringify(b.categories || ["All apps"]);
        const imgsStr = typeof b.gallery_images === "string" ? b.gallery_images : JSON.stringify(b.gallery_images || []);
        const faqsStr = typeof b.faqs === "string" ? b.faqs : JSON.stringify(b.faqs || []);

        const rows = await sql`
          UPDATE apps SET
            is_live = ${b.is_live !== false},
            name = ${b.name},
            slug = ${slug},
            icon_url = ${b.icon_url || ""},
            youtube_url = ${b.youtube_url || ""},
            download_url = ${targetUrl},
            encrypted_gateway_url = ${encrypted},
            categories = ${catsStr},
            custom_categories = ${b.custom_categories || ""},
            app_status = ${b.app_status || "Verified - Green"},
            sort_order = ${Number(b.sort_order || 0)},
            rating = ${String(b.rating || "4.8")},
            version = ${b.version || "v1.0.0"},
            file_size = ${b.file_size || "45 MB"},
            developer = ${b.developer || "Official"},
            badge_new = ${Boolean(b.badge_new)},
            badge_hot = ${Boolean(b.badge_hot)},
            coming_soon = ${Boolean(b.coming_soon)},
            description_html = ${b.description_html || ""},
            extra_banners_html = ${b.extra_banners_html || ""},
            seo_title = ${b.seo_title || ""},
            seo_description = ${b.seo_description || ""},
            seo_keywords = ${b.seo_keywords || ""},
            canonical_url = ${b.canonical_url || ""},
            target_region = ${b.target_region || "Global"},
            og_image_url = ${b.og_image_url || ""},
            gallery_images = ${imgsStr},
            alert_danger = ${b.alert_danger || ""},
            alert_warning = ${b.alert_warning || ""},
            alert_tip = ${b.alert_tip || ""},
            faqs = ${faqsStr},
            updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        if (!rows.length) return jsonResponse(404, { error: "App not found" });
        return jsonResponse(200, { app: rows[0] });
      }
      if (method === "DELETE") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        await sql`DELETE FROM apps WHERE id = ${id}`;
        return jsonResponse(200, { deleted: true });
      }
    }

    // --- NEWS ---
    if (route === "/news" && method === "GET") {
      const includeAll = event.queryStringParameters?.all === "1" && isAdmin;
      const rows = includeAll
        ? await sql`SELECT * FROM news ORDER BY created_at DESC`
        : await sql`SELECT * FROM news WHERE status = 'live' ORDER BY created_at DESC`;
      return jsonResponse(200, { news: rows });
    }

    const newsSlugMatch = route.match(/^\/news\/slug\/([^/]+)$/);
    if (newsSlugMatch && method === "GET") {
      const slug = decodeURIComponent(newsSlugMatch[1]);
      const rows = await sql`SELECT * FROM news WHERE slug = ${slug} AND status = 'live' LIMIT 1`;
      if (!rows.length) return jsonResponse(404, { error: "Article not found" });
      return jsonResponse(200, { article: rows[0] });
    }

    if (route === "/news" && method === "POST") {
      if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
      const b = JSON.parse(event.body || "{}");
      if (!b.headline) return jsonResponse(400, { error: "Article headline is required" });
      const slug = b.slug ? slugify(b.slug) : slugify(b.headline);
      const rows = await sql`
        INSERT INTO news (
          headline, slug, status, cover_image, category, linked_app_id, linked_app_name,
          summary, content_html, seo_keywords, seo_title, seo_description, og_image_url, auto_sync_seo
        ) VALUES (
          ${b.headline}, ${slug}, ${b.status || "live"}, ${b.cover_image || ""},
          ${b.category || "Industry News"}, ${b.linked_app_id ? Number(b.linked_app_id) : null},
          ${b.linked_app_name || ""}, ${b.summary || ""}, ${b.content_html || ""},
          ${b.seo_keywords || ""}, ${b.seo_title || ""}, ${b.seo_description || ""},
          ${b.og_image_url || ""}, ${b.auto_sync_seo !== false}
        )
        RETURNING *
      `;
      return jsonResponse(201, { article: rows[0] });
    }

    const newsIdMatch = route.match(/^\/news\/(\d+)$/);
    if (newsIdMatch) {
      const id = Number(newsIdMatch[1]);
      if (method === "PUT") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        const b = JSON.parse(event.body || "{}");
        const slug = b.slug ? slugify(b.slug) : slugify(b.headline || `news-${id}`);
        const rows = await sql`
          UPDATE news SET
            headline = ${b.headline},
            slug = ${slug},
            status = ${b.status || "live"},
            cover_image = ${b.cover_image || ""},
            category = ${b.category || "Industry News"},
            linked_app_id = ${b.linked_app_id ? Number(b.linked_app_id) : null},
            linked_app_name = ${b.linked_app_name || ""},
            summary = ${b.summary || ""},
            content_html = ${b.content_html || ""},
            seo_keywords = ${b.seo_keywords || ""},
            seo_title = ${b.seo_title || ""},
            seo_description = ${b.seo_description || ""},
            og_image_url = ${b.og_image_url || ""},
            auto_sync_seo = ${b.auto_sync_seo !== false},
            updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        if (!rows.length) return jsonResponse(404, { error: "Article not found" });
        return jsonResponse(200, { article: rows[0] });
      }
      if (method === "DELETE") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        await sql`DELETE FROM news WHERE id = ${id}`;
        return jsonResponse(200, { deleted: true });
      }
    }

    // --- REPORTS ---
    if (route === "/reports" && method === "GET") {
      if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
      const rows = await sql`SELECT * FROM reports ORDER BY created_at DESC`;
      return jsonResponse(200, { reports: rows });
    }

    if (route === "/reports" && method === "POST") {
      const b = JSON.parse(event.body || "{}");
      if (!b.app_name || !b.details) {
        return jsonResponse(400, { error: "App name and details are required" });
      }
      const rows = await sql`
        INSERT INTO reports (app_name, issue_type, details)
        VALUES (${b.app_name}, ${b.issue_type || "Broken Link"}, ${b.details})
        RETURNING *
      `;
      return jsonResponse(201, { report: rows[0] });
    }

    const reportIdMatch = route.match(/^\/reports\/(\d+)$/);
    if (reportIdMatch) {
      const id = Number(reportIdMatch[1]);
      if (method === "PUT") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        const b = JSON.parse(event.body || "{}");
        const rows = await sql`UPDATE reports SET status = ${b.status || "resolved"} WHERE id = ${id} RETURNING *`;
        return jsonResponse(200, { report: rows[0] });
      }
      if (method === "DELETE") {
        if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
        await sql`DELETE FROM reports WHERE id = ${id}`;
        return jsonResponse(200, { deleted: true });
      }
    }

    // --- SETTINGS ---
    if (route === "/settings" && method === "GET") {
      const rows = await sql`SELECT key, value FROM site_settings`;
      const settings: Record<string, string> = {};
      for (const r of rows) settings[r.key] = r.value;
      return jsonResponse(200, { settings });
    }

    if (route === "/settings" && method === "PUT") {
      if (!isAdmin) return jsonResponse(401, { error: "Unauthorized" });
      const b = JSON.parse(event.body || "{}");
      for (const [k, v] of Object.entries(b.settings || {})) {
        await sql`
          INSERT INTO site_settings (key, value, updated_at)
          VALUES (${k}, ${String(v)}, NOW())
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
        `;
      }
      return jsonResponse(200, { saved: true });
    }

    return jsonResponse(404, { error: `Route not found: ${method} ${route}` });
  } catch (err: any) {
    return jsonResponse(500, { error: err?.message || "Server error" });
  }
};
