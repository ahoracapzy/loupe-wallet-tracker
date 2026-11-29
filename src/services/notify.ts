import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification";
import i18n from "@/lib/i18n";
import { formatCurrency } from "@/lib/utils";
import type { LanguageCode } from "@/lib/languages";
import type { Notice } from "./alerts";
import { APP_NAME } from "@/lib/config";

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Asks Windows for permission to show notifications. Returns true when allowed. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    if (inTauri) {
      if (await isPermissionGranted()) return true;
      return (await requestPermission()) === "granted";
    }
    if (typeof Notification === "undefined") return false;
    return Notification.permission === "granted" || (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

export async function showNotification(title: string, body: string): Promise<void> {
  try {
    if (inTauri) sendNotification({ title, body });
    else if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(title, { body });
  } catch {
    /* a notification that cannot be shown must never break a refresh */
  }
}

export function noticeText(notice: Notice, language: LanguageCode): string {
  const { wallet, symbol, usd, pct } = notice.params;
  return String(
    i18n.t(`alerts.notice.${notice.code}`, {
      wallet,
      symbol: symbol ?? "",
      usd: usd === undefined ? "" : formatCurrency(usd, "USD", language),
      pct: pct ?? 0,
    }),
  );
}

export async function sendNotices(notices: Notice[], language: LanguageCode): Promise<void> {
  for (const notice of notices) await showNotification(APP_NAME, noticeText(notice, language));
}
