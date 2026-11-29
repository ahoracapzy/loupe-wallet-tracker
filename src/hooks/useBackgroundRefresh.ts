import { useEffect } from "react";
import { db } from "@/lib/db";
import { useSettings } from "@/hooks/useSettings";
import { refreshAddress, refreshAll } from "@/services/refresh";

const STALE_AFTER_MS = 10 * 60 * 1000;
export const DEFAULT_REFRESH_MINUTES = 15;

/**
 * Keeps the followed wallets fresh while the app is open:
 * once at start-up (only what is missing or out of date), then every few minutes.
 */
export function useBackgroundRefresh() {
  const { refreshMinutes } = useSettings();
  const minutes = refreshMinutes ?? DEFAULT_REFRESH_MINUTES;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [addresses, snapshots] = await Promise.all([db.watchAddresses.toArray(), db.snapshots.toArray()]);
      const byId = new Map(snapshots.map((s) => [s.addressId, s]));
      for (const address of addresses) {
        if (cancelled) return;
        const snap = byId.get(address.id);
        if (!snap || Date.now() - new Date(snap.fetchedAt).getTime() > STALE_AFTER_MS) {
          try {
            await refreshAddress(address);
          } catch {
            /* handled per wallet */
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!minutes) return;
    const timer = setInterval(() => void refreshAll(), minutes * 60_000);
    return () => clearInterval(timer);
  }, [minutes]);
}
