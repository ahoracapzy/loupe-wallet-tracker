import { createHashRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { ActivityPage } from "@/features/activity/ActivityPage";
import { CheckerPage } from "@/features/checker/CheckerPage";
import { WatchlistPage } from "@/features/watchlist/WatchlistPage";
import { AddressPage } from "@/features/watchlist/AddressPage";
import { SettingsPage } from "@/features/settings/SettingsPage";

export const router = createHashRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "watchlist", element: <WatchlistPage /> },
      { path: "address/:id", element: <AddressPage /> },
      { path: "activity", element: <ActivityPage /> },
      { path: "checker", element: <CheckerPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
