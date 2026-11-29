import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Lock } from "lucide-react";
import { updateSettings } from "@/lib/db";
import { useSettings } from "@/hooks/useSettings";
import { LOCK_NOW_EVENT } from "@/lib/autoLock";
import { navItems, settingsNavItem } from "./nav-items";

export function TopBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { hideAmounts, pinHash } = useSettings();
  // address pages (/address/...) belong to the watchlist
  const where = pathname.startsWith("/address") ? "/watchlist" : pathname;
  const current = [...navItems, settingsNavItem].find((item) =>
    item.path === "/" ? where === "/" : where.startsWith(item.path),
  );

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
      <h1 className="font-display text-lg font-semibold text-ink">
        {current ? t(current.labelKey) : ""}
      </h1>
      <div className="flex items-center gap-1">
        {pinHash && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(LOCK_NOW_EVENT))}
            title={t("lock.lockNow")}
            aria-label={t("lock.lockNow")}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-raised hover:text-ink"
          >
            <Lock className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => void updateSettings({ hideAmounts: !hideAmounts })}
          title={hideAmounts ? t("privacy.show") : t("privacy.hide")}
          aria-label={hideAmounts ? t("privacy.show") : t("privacy.hide")}
          aria-pressed={Boolean(hideAmounts)}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-raised hover:text-ink"
        >
          {hideAmounts ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
