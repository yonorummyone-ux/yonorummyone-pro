import React from "react";
import { Shield, FileText, Mail } from "lucide-react";
import type { SiteSettings } from "../lib/types";

export const Info: React.FC<{ settings: SiteSettings }> = ({ settings }) => (
  <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="flex items-center gap-2 text-emerald-400">
        <Shield className="h-5 w-5" />
        <h1 className="text-lg font-bold text-white">About &amp; Disclaimer</h1>
      </div>
      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-300">
        {settings.disclaimer ||
          "YonoRummyOne is an informational app directory and news portal."}
      </p>
    </section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="flex items-center gap-2 text-emerald-400">
        <FileText className="h-5 w-5" />
        <h2 className="text-lg font-bold text-white">Privacy Policy</h2>
      </div>
      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-300">
        {settings.privacy_policy || "We do not collect sensitive personal data."}
      </p>
    </section>

    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="flex items-center gap-2 text-emerald-400">
        <Mail className="h-5 w-5" />
        <h2 className="text-lg font-bold text-white">Contact</h2>
      </div>
      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-300">
        {settings.contact_info || "Reach out via our official support channel."}
      </p>
    </section>
  </main>
);
