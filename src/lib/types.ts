export interface GalleryImage {
  url: string;
  caption: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface AppItem {
  id: number;
  is_live: boolean;
  name: string;
  slug: string;
  icon_url: string;
  youtube_url: string;
  download_url?: string;
  has_gateway?: boolean;
  categories: string; // JSON string array
  custom_categories: string;
  app_status: string;
  sort_order: number;
  rating: string;
  version: string;
  file_size: string;
  developer: string;
  badge_new: boolean;
  badge_hot: boolean;
  coming_soon: boolean;
  description_html: string;
  extra_banners_html: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  canonical_url: string;
  target_region: string;
  og_image_url: string;
  gallery_images: string; // JSON string GalleryImage[]
  alert_danger: string;
  alert_warning: string;
  alert_tip: string;
  faqs: string; // JSON string FaqItem[]
  downloads_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface NewsItem {
  id: number;
  headline: string;
  slug: string;
  status: "live" | "draft";
  cover_image: string;
  category: string;
  linked_app_id: number | null;
  linked_app_name: string;
  summary: string;
  content_html: string;
  seo_keywords: string;
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  auto_sync_seo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ReportItem {
  id: number;
  app_name: string;
  issue_type: string;
  details: string;
  status: string;
  created_at?: string;
}

export type SiteSettings = Record<string, string>;
