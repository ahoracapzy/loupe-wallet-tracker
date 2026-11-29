import { APP_NAME } from "@/lib/config";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { useSettings } from "@/hooks/useSettings";
import { DEFAULT_REFRESH_MINUTES } from "@/hooks/useBackgroundRefresh";
import { updateSettings } from "@/lib/db";
import { formatUnit } from "@/lib/utils";
import { desktopFeaturesAvailable, getAutostart, setAutostart } from "@/lib/tray";
import { alertConfig } from "@/services/alerts";
import { ensureNotificationPermission, showNotification } from "@/services/notify";

const INTERVALS = [0, 5, 15, 30, 60];

/** Settings card: how often wallets are checked, and which desktop notifications to send. */
export function AlertsCard() {
  const { t } = useTranslation();
  const settings = useSettings();
  const config = alertConfig(settings);
  const [denied, setDenied] = useState(false);
  const [autostart, setAutostartState] = useState(false);
  const [bigMove, setBigMove] = useState("");
  const [tradeMin, setTradeMin] = useState("");

  useEffect(() => {
    void getAutostart().then(setAutostartState);
  }, []);
  useEffect(() => {
    setBigMove(String(config.bigMovePct));
    setTradeMin(String(config.tradeMinUsd));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.alertBigMovePct, settings.alertTradeMinUsd]);

  async function toggleNotifications(on: boolean) {
    setDenied(false);
    if (on && !(await ensureNotificationPermission())) {
      setDenied(true);
      return;
    }
    await updateSettings({ notificationsOn: on });
  }

  const saveNumber = (field: "alertBigMovePct" | "alertTradeMinUsd", raw: string) => {
    const value = Number(raw.replace(",", "."));
    if (raw.trim() !== "" && Number.isFinite(value) && value >= 0) void updateSettings({ [field]: value });
  };

  const checkbox = (checked: boolean, onChange: (v: boolean) => void, label: string, disabled = false) => (
    <label className={`flex items-center gap-2 text-sm ${disabled ? "text-muted" : "text-ink"}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("alerts.title")}</CardTitle>
        <Bell className="h-4 w-4 text-muted" />
      </CardHeader>
      <p className="mb-4 text-xs text-muted">{t("alerts.help")}</p>

      <div className="space-y-4">
        <div>
          <Label htmlFor="refresh-interval">{t("alerts.interval")}</Label>
          <Select
            id="refresh-interval"
            value={settings.refreshMinutes ?? DEFAULT_REFRESH_MINUTES}
            onChange={(e) => void updateSettings({ refreshMinutes: Number(e.target.value) })}
          >
            {INTERVALS.map((m) => (
              <option key={m} value={m}>
                {m === 0 ? t("alerts.intervalOff") : formatUnit(m === 60 ? 1 : m, m === 60 ? "hour" : "minute", settings.language)}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-3 rounded-lg border border-border p-3">
          {checkbox(config.enabled, (v) => void toggleNotifications(v), t("alerts.enable"))}
          {denied && <p className="text-xs text-loss">{t("alerts.denied")}</p>}
          <div className={`grid gap-3 sm:grid-cols-2 ${config.enabled ? "" : "opacity-50"}`}>
            <div>
              <Label htmlFor="alert-trade">{t("alerts.tradeMin")}</Label>
              <Input
                id="alert-trade"
                inputMode="decimal"
                value={tradeMin}
                disabled={!config.enabled}
                onChange={(e) => {
                  setTradeMin(e.target.value);
                  saveNumber("alertTradeMinUsd", e.target.value);
                }}
                dir="ltr"
              />
              <p className="mt-1 text-xs text-muted">{t("alerts.zeroOff")}</p>
            </div>
            <div>
              <Label htmlFor="alert-move">{t("alerts.bigMove")}</Label>
              <Input
                id="alert-move"
                inputMode="decimal"
                value={bigMove}
                disabled={!config.enabled}
                onChange={(e) => {
                  setBigMove(e.target.value);
                  saveNumber("alertBigMovePct", e.target.value);
                }}
                dir="ltr"
              />
              <p className="mt-1 text-xs text-muted">{t("alerts.zeroOff")}</p>
            </div>
          </div>
          {checkbox(config.risk, (v) => void updateSettings({ alertRisk: v }), t("alerts.risk"), !config.enabled)}
          <Button
            variant="secondary"
            size="sm"
            disabled={!config.enabled}
            onClick={() => void showNotification(APP_NAME, String(t("alerts.testBody")))}
          >
            {t("alerts.test")}
          </Button>
        </div>

        <div className="space-y-3">
          {checkbox(settings.closeToTray === true, (v) => void updateSettings({ closeToTray: v }), t("alerts.tray"), !desktopFeaturesAvailable)}
          {checkbox(
            autostart,
            (v) => void setAutostart(v).then(setAutostartState),
            t("alerts.autostart"),
            !desktopFeaturesAvailable,
          )}
          <p className="text-xs text-muted">{desktopFeaturesAvailable ? t("alerts.trayHelp") : t("alerts.desktopOnly")}</p>
        </div>
      </div>
    </Card>
  );
}
