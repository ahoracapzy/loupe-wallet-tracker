import { useEffect } from "react";
import { useSettings } from "@/hooks/useSettings";
import { startAutoCheck } from "@/lib/updater";

/** Background update check, unless the user switched it off in Settings. */
export function useAutoUpdateCheck() {
  const enabled = useSettings().autoUpdateCheck !== false;
  useEffect(() => (enabled ? startAutoCheck() : undefined), [enabled]);
}
