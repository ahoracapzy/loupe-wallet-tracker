import { useSyncExternalStore } from "react";
import { db, getSettings, saveRefresh } from "@/lib/db";
import type { WatchAddress } from "@/types";
import { alertConfig, evaluateAlerts } from "./alerts";
import { detectChanges, keepLastGoodData } from "./changes";
import { sendNotices } from "./notify";
import { loadPortfolio } from "./portfolio";

/** Which addresses are being loaded right now (so screens can show a spinner). */
let loading: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function setLoading(next: Set<string>) {
  loading = next;
  listeners.forEach((l) => l());
}

export function useLoadingIds(): ReadonlySet<string> {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => loading,
  );
}

/**
 * Loads one address, saves the result, notes what changed since last time
 * (buys, sells, new risky tokens) and sends desktop notifications if they are switched on.
 */
export async function refreshAddress(address: WatchAddress): Promise<void> {
  if (loading.has(address.id)) return;
  setLoading(new Set(loading).add(address.id));
  try {
    const settings = await getSettings();
    const prev = await db.snapshots.get(address.id);
    const next = keepLastGoodData(prev, await loadPortfolio(address, settings));
    const loadedFresh = next !== prev && next.fetchedAt !== prev?.fetchedAt;
    const events = loadedFresh ? detectChanges(prev, next, Date.now()) : [];
    await saveRefresh(next, events);

    const config = alertConfig(settings);
    if (loadedFresh && config.enabled) {
      const notices = evaluateAlerts({ label: address.label, prev, next, events, config });
      if (notices.length > 0) await sendNotices(notices, settings.language);
    }
  } finally {
    const next = new Set(loading);
    next.delete(address.id);
    setLoading(next);
  }
}

let refreshingAll = false;

export async function refreshAll(): Promise<void> {
  if (refreshingAll) return;
  refreshingAll = true;
  try {
    const addresses = await db.watchAddresses.toArray();
    for (const address of addresses) {
      try {
        await refreshAddress(address);
      } catch {
        /* one wallet failing must not stop the others */
      }
    }
  } finally {
    refreshingAll = false;
  }
}
