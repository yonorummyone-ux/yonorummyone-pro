import React from "react";

export const NotFound: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => (
  <main className="mx-auto max-w-md px-4 py-20 text-center">
    <h1 className="text-4xl font-black text-emerald-400">404</h1>
    <p className="mt-2 text-sm text-slate-400">Page not found.</p>
    <button
      onClick={() => navigate("/")}
      className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white"
    >
      Go to Home
    </button>
  </main>
);
