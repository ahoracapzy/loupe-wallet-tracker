import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyPin } from "@/lib/pin";

/** Full-screen PIN prompt shown at startup when the app lock is on. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const ok = await verifyPin(pin);
    setBusy(false);
    if (ok) {
      onUnlock();
    } else {
      setWrong(true);
      setPin("");
    }
  }

  return (
    <div className="flex h-screen items-center justify-center bg-obsidian p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-xs space-y-4 rounded-card border border-border bg-surface p-6 text-center"
      >
        <div className="mx-auto w-fit rounded-full bg-surface-raised p-3">
          <Lock className="h-5 w-5 text-violet" />
        </div>
        <h1 className="font-display text-lg font-semibold text-ink">{t("lock.screenTitle")}</h1>
        <Input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          dir="ltr"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setWrong(false);
          }}
          className="text-center tracking-widest"
        />
        {wrong && <p className="text-xs text-loss">{t("lock.wrong")}</p>}
        <Button type="submit" className="w-full" disabled={busy || pin.length === 0}>
          {t("lock.unlock")}
        </Button>
      </form>
    </div>
  );
}
