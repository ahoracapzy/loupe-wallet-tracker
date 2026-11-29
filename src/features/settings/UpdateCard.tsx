import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw, Download } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/useSettings";
import { updateSettings } from "@/lib/db";
import { appVersion, checkForUpdates, installUpdate, useUpdateState } from "@/lib/updater";

/** Settings card: current version, "Check for updates" and the automatic-check switch. */
export function UpdateCard() {
  const { t } = useTranslation();
  const settings = useSettings();
  const update = useUpdateState();
  const [version, setVersion] = useState("");

  useEffect(() => {
    void appVersion().then(setVersion);
  }, []);

  const busy =
    update.status === "checking" || update.status === "downloading" || update.status === "installing";

  let message: { kind: "ok" | "error" | "info"; text: string } | null = null;
  if (update.status === "unavailable") message = { kind: "info", text: t("updates.browserOnly") };
  else if (update.status === "upToDate") message = { kind: "ok", text: t("updates.upToDate") };
  else if (update.status === "error") message = { kind: "error", text: t("updates.failed") };
  else if (update.status === "available")
    message = { kind: "info", text: t("updates.available", { version: update.version }) };
  else if (update.status === "downloading")
    message = {
      kind: "info",
      text:
        update.percent === null
          ? t("updates.downloadingNoPercent")
          : t("updates.downloading", { percent: update.percent }),
    };
  else if (update.status === "installing") message = { kind: "info", text: t("updates.installing") };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("updates.title")}</CardTitle>
        <span className="text-xs text-muted" dir="ltr">
          {t("updates.current", { version })}
        </span>
      </CardHeader>
      <p className="mb-4 text-xs text-muted">{t("updates.help")}</p>

      <div className="flex flex-wrap gap-2">
        {update.status === "available" ? (
          <Button onClick={() => void installUpdate()}>
            <Download className="h-4 w-4" />
            {t("updates.install")}
          </Button>
        ) : (
          <Button
            variant="secondary"
            disabled={busy || update.status === "unavailable"}
            onClick={() => void checkForUpdates(false)}
          >
            <RefreshCw className={update.status === "checking" ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            {update.status === "checking" ? t("updates.checking") : t("updates.check")}
          </Button>
        )}
      </div>

      {message && (
        <p
          className={
            message.kind === "ok"
              ? "mt-3 text-sm text-gain"
              : message.kind === "error"
                ? "mt-3 text-sm text-loss"
                : "mt-3 text-sm text-muted"
          }
        >
          {message.text}
        </p>
      )}
      {update.status === "available" && update.notes && (
        <p className="mt-2 whitespace-pre-line text-xs text-muted">{update.notes}</p>
      )}

      <label className="mt-4 flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={settings.autoUpdateCheck !== false}
          onChange={(e) => void updateSettings({ autoUpdateCheck: e.target.checked })}
        />
        {t("updates.auto")}
      </label>
      <p className="mt-2 text-xs text-muted">{t("updates.privacy")}</p>
    </Card>
  );
}
