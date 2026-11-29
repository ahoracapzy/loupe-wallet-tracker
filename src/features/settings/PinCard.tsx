import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Lock } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { updateSettings } from "@/lib/db";
import { AUTO_LOCK_CHOICES } from "@/lib/autoLock";
import { useSettings } from "@/hooks/useSettings";
import { clearPin, setPin, verifyPin } from "@/lib/pin";

const MIN_PIN_LENGTH = 4;

/** Optional app lock: ask for a PIN every time the app opens. */
export function PinCard() {
  const { t } = useTranslation();
  const { pinHash, autoLockMinutes } = useSettings();
  const hasPin = Boolean(pinHash);
  const [pin, setPinText] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSet() {
    setDone(null);
    if (pin.length < MIN_PIN_LENGTH) return setError(t("lock.tooShort", { count: MIN_PIN_LENGTH }));
    if (pin !== confirm) return setError(t("lock.mismatch"));
    await setPin(pin);
    setPinText("");
    setConfirm("");
    setError(null);
    setDone(t("lock.enabled"));
  }

  async function onRemove() {
    setDone(null);
    if (!(await verifyPin(pin))) return setError(t("lock.wrong"));
    await clearPin();
    setPinText("");
    setError(null);
    setDone(t("lock.disabled"));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("lock.title")}</CardTitle>
        <Lock className="h-4 w-4 text-violet" />
      </CardHeader>
      <p className="mb-4 text-xs text-muted">{hasPin ? t("lock.helpOn") : t("lock.helpOff")}</p>

      <div className="space-y-3">
        <div>
          <Label htmlFor="pin">{hasPin ? t("lock.currentPin") : t("lock.newPin")}</Label>
          <Input
            id="pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            value={pin}
            onChange={(e) => setPinText(e.target.value)}
          />
        </div>
        {!hasPin && (
          <div>
            <Label htmlFor="pin-confirm">{t("lock.confirmPin")}</Label>
            <Input
              id="pin-confirm"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              dir="ltr"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
        )}
        {hasPin && (
          <div>
            <Label htmlFor="auto-lock">{t("lock.autoLock")}</Label>
            <Select id="auto-lock" value={String(autoLockMinutes ?? 0)} onChange={(e) => void updateSettings({ autoLockMinutes: Number(e.target.value) })}>
              {AUTO_LOCK_CHOICES.map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? t("lock.autoLockOff") : t("lock.autoLockAfter", { count: m })}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-[11px] text-muted">{t("lock.autoLockHelp")}</p>
          </div>
        )}
        {error && <p className="text-xs text-loss">{error}</p>}
        {done && <p className="text-sm text-gain">{done}</p>}
        {hasPin ? (
          <Button variant="danger" onClick={onRemove} disabled={pin.length === 0}>
            {t("lock.remove")}
          </Button>
        ) : (
          <Button onClick={onSet} disabled={pin.length === 0}>
            {t("lock.set")}
          </Button>
        )}
      </div>
    </Card>
  );
}
