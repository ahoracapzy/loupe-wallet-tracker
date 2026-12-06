import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { UpdateBanner } from "./UpdateBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAutoUpdateCheck } from "@/hooks/useAutoUpdateCheck";
import { useBackgroundRefresh } from "@/hooks/useBackgroundRefresh";
import { useTray } from "@/lib/tray";

export function AppShell() {
  useAutoUpdateCheck();
  useBackgroundRefresh();
  useTray();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const mainRef = useRef<HTMLElement>(null);
  const [showTop, setShowTop] = useState(false);

  // Opening another screen always starts at its top.
  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 }); // the scroll event hides the button again
  }, [pathname]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-obsidian text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <UpdateBanner />
        <main ref={mainRef} onScroll={(e) => setShowTop(e.currentTarget.scrollTop > 400)} className="flex-1 overflow-y-auto p-6">
          {/* key: a screen that crashed gets a fresh start when you open another one */}
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
        {showTop && (
          <button
            type="button"
            onClick={() => mainRef.current?.scrollTo?.({ top: 0, behavior: "smooth" })}
            title={t("common.backToTop")}
            aria-label={t("common.backToTop")}
            className="fixed bottom-6 end-8 z-20 rounded-full border border-border bg-surface-raised p-3 text-ink shadow-lg transition-colors hover:border-cyan hover:text-cyan"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
