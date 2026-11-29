import type { LucideIcon } from "lucide-react";
import { Activity, Eye, LayoutDashboard, SearchCheck, Settings } from "lucide-react";

export interface NavItem {
  path: string;
  labelKey: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { path: "/", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { path: "/watchlist", labelKey: "nav.watchlist", icon: Eye },
  { path: "/activity", labelKey: "nav.activity", icon: Activity },
  { path: "/checker", labelKey: "nav.checker", icon: SearchCheck },
];

export const settingsNavItem: NavItem = {
  path: "/settings",
  labelKey: "nav.settings",
  icon: Settings,
};
