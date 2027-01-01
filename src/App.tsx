import React, { useEffect, useState } from "react";
import { api, getAuthToken } from "./lib/api";
import type { SiteSettings } from "./lib/types";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { Home } from "./pages/Home";
import { AppDetail } from "./pages/AppDetail";
import { News } from "./pages/News";
import { NewsDetail } from "./pages/NewsDetail";
import { Report } from "./pages/Report";
import { Info } from "./pages/Info";
import { AdminLogin } from "./pages/AdminLogin";
import { Admin } from "./pages/Admin";
import { NotFound } from "./pages/NotFound";

export function App() {
  const [path, setPath] = useState(() => window.location.pathname || "/");
  const [settings, setSettings] = useState<SiteSettings>({});
  const [authed, setAuthed] = useState<boolean>(Boolean(getAuthToken()));

  const navigate = (to: string) => {
    if (to !== window.location.pathname) {
      window.history.pushState({}, "", to);
    }
    setPath(to);
    window.scrollTo({ top: 0 });
  };

  const loadSettings = () => {
    api
      .getSettings()
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});
  };

  useEffect(() => {
    loadSettings();
    const onPop = () => setPath(window.location.pathname || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (path.startsWith("/admin") && path !== "/admin/login") {
      api
        .verifyAuth()
        .then(() => setAuthed(true))
        .catch(() => {
          setAuthed(false);
          navigate("/admin/login");
        });
    }
  }, [path]);

  if (path === "/admin/login") {
    return (
      <AdminLogin
        onSuccess={() => {
          setAuthed(true);
          navigate("/admin");
        }}
      />
    );
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    if (!authed) {
      return (
        <AdminLogin
          onSuccess={() => {
            setAuthed(true);
            navigate("/admin");
          }}
        />
      );
    }
    return <Admin navigate={navigate} onSettingsUpdated={loadSettings} />;
  }

  const appMatch = path.match(/^\/app\/([^/]+)$/);
  const newsMatch = path.match(/^\/news\/([^/]+)$/);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar
        siteName={settings.site_name || "YonoRummyOne"}
        currentPath={path}
        navigate={navigate}
      />
      <div className="flex-1">
        {path === "/" && <Home settings={settings} navigate={navigate} />}
        {appMatch && <AppDetail slug={decodeURIComponent(appMatch[1])} navigate={navigate} />}
        {path === "/news" && <News navigate={navigate} />}
        {newsMatch && <NewsDetail slug={decodeURIComponent(newsMatch[1])} navigate={navigate} />}
        {path === "/report" && <Report />}
        {path === "/info" && <Info settings={settings} />}
        {!["/", "/news", "/report", "/info"].includes(path) && !appMatch && !newsMatch && (
          <NotFound navigate={navigate} />
        )}
      </div>
      <Footer settings={settings} navigate={navigate} />
    </div>
  );
}

export default App;
