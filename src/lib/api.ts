import type { AppItem, NewsItem, ReportItem, SiteSettings } from "./types";

const TOKEN_KEY = "yro_admin_token";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  login: (password: string) =>
    request<{ ok: boolean; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  verifyAuth: () => request<{ authenticated: boolean }>("/auth/verify"),

  getApps: (all = false) =>
    request<{ apps: AppItem[] }>(`/apps${all ? "?all=1" : ""}`),
  getAppBySlug: (slug: string) =>
    request<{ app: AppItem }>(`/apps/slug/${encodeURIComponent(slug)}`),
  createApp: (payload: Partial<AppItem>) =>
    request<{ app: AppItem }>("/apps", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateApp: (id: number, payload: Partial<AppItem>) =>
    request<{ app: AppItem }>(`/apps/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteApp: (id: number) =>
    request<{ deleted: boolean }>(`/apps/${id}`, { method: "DELETE" }),
  triggerGateway: (slug: string) =>
    request<{ url: string; encrypted: boolean }>(`/gateway/${encodeURIComponent(slug)}`, {
      method: "POST",
    }),

  getNews: (all = false) =>
    request<{ news: NewsItem[] }>(`/news${all ? "?all=1" : ""}`),
  getNewsBySlug: (slug: string) =>
    request<{ article: NewsItem }>(`/news/slug/${encodeURIComponent(slug)}`),
  createNews: (payload: Partial<NewsItem>) =>
    request<{ article: NewsItem }>("/news", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateNews: (id: number, payload: Partial<NewsItem>) =>
    request<{ article: NewsItem }>(`/news/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteNews: (id: number) =>
    request<{ deleted: boolean }>(`/news/${id}`, { method: "DELETE" }),

  getReports: () => request<{ reports: ReportItem[] }>("/reports"),
  submitReport: (payload: { app_name: string; issue_type: string; details: string }) =>
    request<{ report: ReportItem }>("/reports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateReportStatus: (id: number, status: string) =>
    request<{ report: ReportItem }>(`/reports/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
  deleteReport: (id: number) =>
    request<{ deleted: boolean }>(`/reports/${id}`, { method: "DELETE" }),

  getSettings: () => request<{ settings: SiteSettings }>("/settings"),
  saveSettings: (settings: SiteSettings) =>
    request<{ saved: boolean }>("/settings", {
      method: "PUT",
      body: JSON.stringify({ settings }),
    }),
};
