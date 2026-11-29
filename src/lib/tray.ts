import { useEffect, useState } from "react";
import { TrayIcon } from "@tauri-apps/api/tray";
import { Menu } from "@tauri-apps/api/menu";
import { defaultWindowIcon } from "@tauri-apps/api/app";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { exit } from "@tauri-apps/plugin-process";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/hooks/useSettings";
import { APP_NAME } from "@/lib/config";

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
export const desktopFeaturesAvailable = inTauri;

let tray: TrayIcon | null = null;
let creating: Promise<TrayIcon | null> | null = null;

async function showWindow() {
  const win = getCurrentWindow();
  await win.show();
  await win.unminimize();
  await win.setFocus();
}

async function buildMenu(openLabel: string, quitLabel: string) {
  return Menu.new({
    items: [
      { id: "open", text: openLabel, action: () => void showWindow() },
      { id: "quit", text: quitLabel, action: () => void exit(0) },
    ],
  });
}

/** Creates the tray icon once. If it cannot be created, the window is shown so the app is never "lost". */
async function ensureTray(openLabel: string, quitLabel: string): Promise<TrayIcon | null> {
  if (tray) return tray;
  if (!creating) {
    creating = (async () => {
      try {
        const icon = await defaultWindowIcon();
        tray = await TrayIcon.new({
          icon: icon ?? undefined,
          tooltip: APP_NAME,
          menu: await buildMenu(openLabel, quitLabel),
          showMenuOnLeftClick: false,
          action: (event) => {
            if (event.type === "Click" && event.button === "Left" && event.buttonState === "Up") void showWindow();
          },
        });
        return tray;
      } catch {
        try {
          if (!(await getCurrentWindow().isVisible())) await showWindow();
        } catch {
          /* nothing else we can do */
        }
        return null;
      } finally {
        creating = null;
      }
    })();
  }
  return creating;
}

/**
 * System tray icon, plus "closing the window keeps the app running" when the user chose that.
 * Closing is only intercepted once the tray icon really exists.
 */
export function useTray() {
  const { t, i18n } = useTranslation();
  const { closeToTray, notificationsOn } = useSettings();
  const [ready, setReady] = useState(false);
  const wantTray = closeToTray === true || notificationsOn === true;

  useEffect(() => {
    if (!inTauri || !wantTray) return;
    let cancelled = false;
    void (async () => {
      const created = await ensureTray(t("tray.open"), t("tray.quit"));
      if (cancelled || !created) return;
      await created.setMenu(await buildMenu(t("tray.open"), t("tray.quit")));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // The menu text follows the interface language.
  }, [wantTray, i18n.language, t]);

  useEffect(() => {
    if (!inTauri || !ready || closeToTray !== true) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    void getCurrentWindow()
      .onCloseRequested((event) => {
        event.preventDefault();
        void getCurrentWindow().hide();
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [ready, closeToTray]);
}

export async function getAutostart(): Promise<boolean> {
  if (!inTauri) return false;
  try {
    return await isEnabled();
  } catch {
    return false;
  }
}

export async function setAutostart(on: boolean): Promise<boolean> {
  if (!inTauri) return false;
  try {
    if (on) await enable();
    else await disable();
    return await isEnabled();
  } catch {
    return await getAutostart();
  }
}
