import { Outlet, useLocation } from "react-router-dom";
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
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-obsidian text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <UpdateBanner />
        <main className="flex-1 overflow-y-auto p-6">
          {/* key: a screen that crashed gets a fresh start when you open another one */}
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
