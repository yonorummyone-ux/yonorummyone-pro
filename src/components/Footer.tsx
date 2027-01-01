import React from "react";
import type { SiteSettings } from "../lib/types";

interface FooterProps {
  settings: SiteSettings;
  navigate: (to: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, navigate }) => (
  <footer className="mt-12 border-t border-slate-800 bg-slate-950 py-8 text-sm text-slate-400">
    <div className="mx-auto max-w-5xl px-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-bold text-white">{settings.site_name || "YonoRummyOne"}</div>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400">
            {settings.disclaimer ||
              "Independent informational app directory. We do not host or operate real-money gaming."}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-300">
          <button onClick={() => navigate("/info")} className="hover:text-emerald-400">
            Privacy Policy
          </button>
          <button onClick={() => navigate("/info")} className="hover:text-emerald-400">
            Contact
          </button>
          <button onClick={() => navigate("/report")} className="hover:text-emerald-400">
            Report Issue
          </button>
          <a href="/sitemap.xml" className="hover:text-emerald-400">
            Sitemap
          </a>
        </div>
      </div>
      <div className="mt-6 border-t border-slate-900 pt-4 text-xs text-slate-500">
        © {new Date().getFullYear()} {settings.site_name || "YonoRummyOne"}. All rights reserved.
      </div>
    </div>
  </footer>
);
