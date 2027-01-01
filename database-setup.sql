-- YonoRummyOne Pro — Neon PostgreSQL Schema (v2.0)
-- Run once in Neon Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS apps (
  id SERIAL PRIMARY KEY,
  is_live BOOLEAN DEFAULT TRUE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon_url TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  download_url TEXT NOT NULL DEFAULT '',
  encrypted_gateway_url TEXT DEFAULT '',
  categories TEXT DEFAULT '["All apps"]',
  custom_categories TEXT DEFAULT '',
  app_status TEXT DEFAULT 'Verified - Green',
  sort_order INTEGER DEFAULT 0,
  rating TEXT DEFAULT '4.8',
  version TEXT NOT NULL DEFAULT 'v1.0.0',
  file_size TEXT NOT NULL DEFAULT '45 MB',
  developer TEXT NOT NULL DEFAULT 'Official',
  badge_new BOOLEAN DEFAULT FALSE,
  badge_hot BOOLEAN DEFAULT FALSE,
  coming_soon BOOLEAN DEFAULT FALSE,
  description_html TEXT DEFAULT '',
  extra_banners_html TEXT DEFAULT '',
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  seo_keywords TEXT DEFAULT '',
  canonical_url TEXT DEFAULT '',
  target_region TEXT DEFAULT 'Global',
  og_image_url TEXT DEFAULT '',
  gallery_images TEXT DEFAULT '[]',
  alert_danger TEXT DEFAULT '',
  alert_warning TEXT DEFAULT '',
  alert_tip TEXT DEFAULT '',
  faqs TEXT DEFAULT '[]',
  downloads_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Safe migrations if upgrading from v1
ALTER TABLE apps ADD COLUMN IF NOT EXISTS is_live BOOLEAN DEFAULT TRUE;
ALTER TABLE apps ADD COLUMN IF NOT EXISTS youtube_url TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS encrypted_gateway_url TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS categories TEXT DEFAULT '["All apps"]';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS custom_categories TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS app_status TEXT DEFAULT 'Verified - Green';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS badge_new BOOLEAN DEFAULT FALSE;
ALTER TABLE apps ADD COLUMN IF NOT EXISTS badge_hot BOOLEAN DEFAULT FALSE;
ALTER TABLE apps ADD COLUMN IF NOT EXISTS coming_soon BOOLEAN DEFAULT FALSE;
ALTER TABLE apps ADD COLUMN IF NOT EXISTS description_html TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS extra_banners_html TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS seo_title TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS seo_description TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS seo_keywords TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS canonical_url TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS target_region TEXT DEFAULT 'Global';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS og_image_url TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS gallery_images TEXT DEFAULT '[]';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS alert_danger TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS alert_warning TEXT DEFAULT '';
ALTER TABLE apps ADD COLUMN IF NOT EXISTS alert_tip TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS news (
  id SERIAL PRIMARY KEY,
  headline TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'live',
  cover_image TEXT DEFAULT '',
  category TEXT DEFAULT 'Industry News',
  linked_app_id INTEGER DEFAULT NULL,
  linked_app_name TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  seo_keywords TEXT DEFAULT '',
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  og_image_url TEXT DEFAULT '',
  auto_sync_seo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE news ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'live';
ALTER TABLE news ADD COLUMN IF NOT EXISTS linked_app_id INTEGER DEFAULT NULL;
ALTER TABLE news ADD COLUMN IF NOT EXISTS linked_app_name TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS content_html TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS seo_keywords TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS seo_title TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS seo_description TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS og_image_url TEXT DEFAULT '';
ALTER TABLE news ADD COLUMN IF NOT EXISTS auto_sync_seo BOOLEAN DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  app_name TEXT NOT NULL,
  issue_type TEXT DEFAULT 'Broken Link',
  details TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO site_settings (key, value) VALUES
  ('site_name', 'YonoRummyOne'),
  ('site_url', ''),
  ('tagline', 'Verified App Directory, Latest Versions & Industry News'),
  ('banner_text', 'Welcome to YonoRummyOne — Explore verified app releases, video reviews & security alerts.'),
  ('contact_info', 'Contact our editorial team via the official support link.'),
  ('disclaimer', 'YonoRummyOne is an independent informational app directory and news portal. We do not host or provide real-money gaming services.'),
  ('privacy_policy', 'We respect user privacy and do not collect sensitive personal data. Issue reports are used solely to maintain accurate listings.'),
  ('seo_title', 'YonoRummyOne — Verified App Directory & Latest Updates'),
  ('seo_description', 'Browse verified Android apps, version changelogs, security alerts, FAQs, and news on YonoRummyOne.')
ON CONFLICT (key) DO NOTHING;
