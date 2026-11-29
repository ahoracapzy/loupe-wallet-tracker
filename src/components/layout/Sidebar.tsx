import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/config";
import { navItems, settingsNavItem } from "./nav-items";

export function Sidebar() {
  const { t } = useTranslation();

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-e border-border bg-obsidian">
      <div className="flex items-center gap-2 px-5 py-5">
        <LoupeMark className="h-7 w-7" />
        <span className="font-display text-base font-semibold text-ink">{APP_NAME}</span>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => (
          <SidebarLink key={item.path} path={item.path} label={t(item.labelKey)} icon={item.icon} />
        ))}
      </nav>

      <div className="border-t border-border px-3 py-3">
        <SidebarLink
          path={settingsNavItem.path}
          label={t(settingsNavItem.labelKey)}
          icon={settingsNavItem.icon}
        />
      </div>
    </aside>
  );
}

function SidebarLink({
  path,
  label,
  icon: Icon,
}: {
  path: string;
  label: string;
  icon: (typeof navItems)[number]["icon"];
}) {
  return (
    <NavLink
      to={path}
      end={path === "/"}
      className={({ isActive }) =>
        cn(
          "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          isActive ? "bg-surface text-ink" : "text-muted hover:bg-surface hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="brand-gradient absolute inset-y-1 start-0 w-0.5 rounded-full" />
          )}
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

/** The Loupe mark: a magnifying lens with the signature violet → cyan edge, legible down to 16px. */
export function LoupeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="loupe-mark-gradient" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#121219" stroke="url(#loupe-mark-gradient)" strokeWidth="2" />
      <circle cx="21.5" cy="21.5" r="8.5" fill="none" stroke="#f3f3f7" strokeWidth="3.4" />
      <path d="M28 28l8 8" fill="none" stroke="#f3f3f7" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
