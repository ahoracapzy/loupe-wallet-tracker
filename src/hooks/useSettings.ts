import { useLiveQuery } from "dexie-react-hooks";
import { peekSettings } from "@/lib/db";
import type { AppSettings } from "@/types";

const FALLBACK: AppSettings = { id: "app", language: "en", theme: "dark" };

/**
 * Live app settings, always defined (falls back while the first read
 * resolves, or before the one-time default row has been created — see
 * ensureSettingsExist(), called once at app startup in App.tsx).
 */
export function useSettings(): AppSettings {
  const settings = useLiveQuery(() => peekSettings(), []);
  return settings ?? FALLBACK;
}
