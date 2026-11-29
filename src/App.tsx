import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { RouterProvider } from "react-router-dom";
import i18n, { applyDocumentDirection } from "@/lib/i18n";
import { ensureSettingsExist, peekSettings } from "@/lib/db";
import { useSettings } from "@/hooks/useSettings";
import { LockScreen } from "@/components/LockScreen";
import { LOCK_NOW_EVENT, useAutoLock } from "@/lib/autoLock";
import { updateSettings } from "@/lib/db";
import { router } from "@/routes";

export default function App() {
  const settings = useSettings();

  // Wrapped in an object so "still loading" (undefined) is different from
  // "loaded, but no settings row yet" ({ settings: undefined }).
  const loaded = useLiveQuery(async () => ({ settings: await peekSettings() }), []);
  const [lockState, setLockState] = useState<"checking" | "locked" | "open">("checking");

  // One-time, outside of any liveQuery: create the settings row if this
  // is the first launch. useSettings() picks up the change reactively.
  useEffect(() => {
    ensureSettingsExist();
  }, []);

  // Decide once, at startup, whether the PIN screen is needed. (Setting a
  // PIN later from Settings does not lock you out of the open session.)
  useEffect(() => {
    if (loaded && lockState === "checking") {
      setLockState(loaded.settings?.pinHash ? "locked" : "open");
    }
  }, [loaded, lockState]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  // Privacy mode blurs every amount (class "sensitive"); Ctrl/Cmd + Shift + H toggles it.
  useEffect(() => {
    document.documentElement.dataset.private = settings.hideAmounts ? "true" : "false";
  }, [settings.hideAmounts]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        void updateSettings({ hideAmounts: !settings.hideAmounts });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings.hideAmounts]);

  // Lock again after a while of inactivity, or when the lock button is pressed.
  const lockNow = useCallback(() => setLockState("locked"), []);
  const hasPin = Boolean(settings.pinHash);
  useAutoLock(lockState === "open", hasPin, settings.autoLockMinutes, lockNow);
  useEffect(() => {
    if (!hasPin) return;
    window.addEventListener(LOCK_NOW_EVENT, lockNow);
    return () => window.removeEventListener(LOCK_NOW_EVENT, lockNow);
  }, [hasPin, lockNow]);

  useEffect(() => {
    if (i18n.language !== settings.language) {
      i18n.changeLanguage(settings.language);
    }
    applyDocumentDirection(settings.language);
  }, [settings.language]);

  if (lockState === "checking") return null;
  if (lockState === "locked") return <LockScreen onUnlock={() => setLockState("open")} />;
  return <RouterProvider router={router} />;
}
