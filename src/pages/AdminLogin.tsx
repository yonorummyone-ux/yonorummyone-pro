import React, { useState } from "react";
import { Lock, Eye, EyeOff, Smartphone } from "lucide-react";
import { api, setAuthToken } from "../lib/api";
import { usePwaInstall } from "../hooks/usePwaInstall";

export const AdminLogin: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { canInstall, promptInstall } = usePwaInstall();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(password);
      setAuthToken(res.token);
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Invalid password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <img src="/icon-192.png" alt="Logo" className="h-11 w-11 rounded-xl" />
          <div>
            <h1 className="text-lg font-extrabold text-white">YonoRummyOne Admin</h1>
            <p className="text-xs text-slate-400">Pro CMS + SEO + Neon Database</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Admin Password
            </label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter ADMIN_PASSWORD"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-3 pr-10 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-2.5 text-slate-400"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-950/60 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            disabled={loading}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white"
          >
            <Lock className="h-4 w-4" /> {loading ? "Logging in..." : "Login to Admin"}
          </button>

          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 py-2.5 text-xs font-bold text-emerald-300"
            >
              <Smartphone className="h-4 w-4" /> Install Admin App on Phone
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
