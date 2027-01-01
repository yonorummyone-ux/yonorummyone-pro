import React, { useState } from "react";
import { Menu, X, ShieldCheck, Smartphone } from "lucide-react";
import { usePwaInstall } from "../hooks/usePwaInstall";

interface NavbarProps {
  siteName: string;
  currentPath: string;
  navigate: (to: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ siteName, currentPath, navigate }) => {
  const [open, setOpen] = useState(false);
  const { canInstall, promptInstall } = usePwaInstall();

  const links = [
    { label: "Apps", path: "/" },
    { label: "News", path: "/news" },
    { label: "Report", path: "/report" },
    { label: "Info", path: "/info" },
  ];

  const handleNav = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <button onClick={() => handleNav("/")} className="flex items-center gap-2.5 text-left">
          <img
            src="/icon-192.png"
            alt="Logo"
            className="h-9 w-9 rounded-xl border border-emerald-500/40 object-cover"
          />
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">
              {siteName || "YonoRummyOne"}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Verified Catalog
            </div>
          </div>
        </button>

        <nav className="hidden items-center gap-1 sm:flex">
          {links.map((item) => (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                currentPath === item.path
                  ? "bg-emerald-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
          {canInstall && (
            <button
              onClick={promptInstall}
              className="ml-2 flex items-center gap-1 rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-bold text-emerald-300"
            >
              <Smartphone className="h-3.5 w-3.5" /> Install App
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:hidden">
          {canInstall && (
            <button
              onClick={promptInstall}
              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              <Smartphone className="h-3.5 w-3.5" /> Install
            </button>
          )}
          <button
            onClick={() => setOpen(!open)}
            aria-label="Toggle Menu"
            className="rounded-lg border border-slate-800 p-2 text-slate-300"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 sm:hidden">
          <div className="flex flex-col gap-1.5">
            {links.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  currentPath === item.path
                    ? "bg-emerald-600 text-white"
                    : "text-slate-200 hover:bg-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              onClick={() => handleNav("/info")}
              className="mt-1 border-t border-slate-800 pt-2 text-left text-xs text-slate-400"
            >
              Privacy Policy &amp; Contact
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
