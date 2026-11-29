import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { installUpdate, useUpdateState } from "@/lib/updater";

/** Slim bar at the top: "a new version is ready". Hidden until an update is found. */
export function UpdateBanner() {
  const { t } = useTranslation();
  const update = useUpdateState();
  const [dismissed, setDismissed] = useState(false);

  if (update.status === "downloading" || update.status === "installing") {
    return (
      <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-6 py-2 text-sm text-ink">
        {update.status === "installing"
          ? t("updates.installing")
          : update.percent === null
            ? t("updates.downloadingNoPercent")
            : t("updates.downloading", { percent: update.percent })}
      </div>
    );
  }
  if (update.status !== "available" || dismissed) return null;

  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-6 py-2 text-sm text-ink">
      <span className="min-w-0 flex-1">{t("updates.banner", { version: update.version })}</span>
      <Button size="sm" onClick={() => void installUpdate()}>
        {t("updates.install")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>
        {t("updates.later")}
      </Button>
    </div>
  );
}
