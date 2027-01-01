import React, { useState } from "react";
import { Flag, CheckCircle2 } from "lucide-react";
import { api } from "../lib/api";

export const Report: React.FC = () => {
  const [appName, setAppName] = useState("");
  const [issueType, setIssueType] = useState("Broken Download Link");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.submitReport({ app_name: appName, issue_type: issueType, details });
      setSuccess(true);
      setAppName("");
      setDetails("");
    } catch (err: any) {
      setError(err.message || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-5 flex items-center gap-2.5">
        <Flag className="h-6 w-6 text-amber-400" />
        <div>
          <h1 className="text-xl font-extrabold text-white">Report an App Issue</h1>
          <p className="text-xs text-slate-400">Broken link, outdated version, or wrong details?</p>
        </div>
      </div>

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          Report submitted! Our team will review it soon.
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-950/40 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">App Name *</label>
          <input
            required
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            placeholder="e.g. Yono Rummy"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Issue Type</label>
          <select
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
          >
            <option>Broken Download Link</option>
            <option>Outdated Version</option>
            <option>Security / Alert Concern</option>
            <option>Other Feedback</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Details *</label>
          <textarea
            required
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe what went wrong..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
          />
        </div>
        <button
          disabled={submitting}
          type="submit"
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
        >
          {submitting ? "Submitting..." : "Submit Report"}
        </button>
      </form>
    </main>
  );
};
