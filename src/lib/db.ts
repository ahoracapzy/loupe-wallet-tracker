import Dexie, { type EntityTable } from "dexie";
import type { ActivityEvent, AppSettings, HistoryPoint, PortfolioSnapshot, WatchAddress } from "@/types";
import { shouldRecordPoint } from "@/lib/series";
import { normalizeLanguage } from "@/lib/languages";

/**
 * LoupeDatabase: everything the app remembers, stored in IndexedDB on the
 * user's own computer. Nothing here is ever uploaded anywhere.
 */
class LoupeDatabase extends Dexie {
  watchAddresses!: EntityTable<WatchAddress, "id">;
  snapshots!: EntityTable<PortfolioSnapshot, "addressId">;
  settings!: EntityTable<AppSettings, "id">;
  history!: EntityTable<HistoryPoint, "id">;
  events!: EntityTable<ActivityEvent, "id">;

  constructor() {
    super("loupe");
    // v1 and v2 belonged to the first, accounting-style version of the app.
    // They are kept so people upgrading from it open cleanly, then removed in v3.
    this.version(1).stores({
      accounts: "id, type, currency",
      holdings: "id, accountId, symbol",
      transactions: "id, accountId, date, type, category",
      goals: "id, deadline",
      settings: "id",
    });
    this.version(2).stores({
      transactions: "id, accountId, date, type, category, transferId",
      prices: "symbol",
      rates: "currency",
      budgets: "category",
      recurring: "id, accountId, nextDate",
    });
    this.version(3).stores({
      accounts: null,
      holdings: null,
      transactions: null,
      goals: null,
      prices: null,
      rates: null,
      budgets: null,
      recurring: null,
      watchAddresses: "id, address, createdAt",
      snapshots: "addressId",
      settings: "id",
    });
    // v4: value history (dashboard chart) and the activity feed.
    this.version(4).stores({
      history: "++id, [addressId+ts], ts",
      events: "id, ts, addressId",
    });
  }
}

export const db = new LoupeDatabase();

export function newId(): string {
  return crypto.randomUUID();
}

/* ---------------------------- Settings ---------------------------- */

const DEFAULT_SETTINGS: AppSettings = {
  id: "app",
  language: "en",
  theme: "dark",
};

/** Old versions stored fields that no longer exist; drop them and fix the language. */
function cleanSettings(row: AppSettings): AppSettings {
  const { language, ...rest } = row as AppSettings & { calendar?: unknown; baseCurrency?: unknown };
  delete rest.calendar;
  delete rest.baseCurrency;
  return { ...rest, language: normalizeLanguage(language) };
}

export async function getSettings(): Promise<AppSettings> {
  const existing = await db.settings.get("app");
  if (existing) return cleanSettings(existing);
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

/**
 * Pure read, no write, so it is safe to call from useLiveQuery. (Dexie's
 * liveQuery runs in a read-only transaction and throws if it writes.)
 * Call ensureSettingsExist() once, outside of liveQuery, to create the row.
 */
export async function peekSettings(): Promise<AppSettings | undefined> {
  const existing = await db.settings.get("app");
  return existing ? cleanSettings(existing) : undefined;
}

export async function ensureSettingsExist(): Promise<void> {
  const existing = await db.settings.get("app");
  if (!existing) await db.settings.put(DEFAULT_SETTINGS);
  else await db.settings.put(cleanSettings(existing));
}

export async function updateSettings(patch: Partial<Omit<AppSettings, "id">>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: "app" });
}

/* ----------------------- Watched addresses ----------------------- */

export async function addWatchAddress(input: Omit<WatchAddress, "id" | "createdAt">): Promise<WatchAddress> {
  const row: WatchAddress = { ...input, id: newId(), createdAt: new Date().toISOString() };
  await db.watchAddresses.add(row);
  return row;
}

export async function findWatchAddress(address: string): Promise<WatchAddress | undefined> {
  return db.watchAddresses.where("address").equals(address).first();
}

export async function renameWatchAddress(id: string, label: string): Promise<void> {
  await db.watchAddresses.update(id, { label });
}

export async function deleteWatchAddress(id: string): Promise<void> {
  await db.transaction("rw", [db.watchAddresses, db.snapshots, db.history, db.events], async () => {
    await db.watchAddresses.delete(id);
    await db.snapshots.delete(id);
    await db.history.where("addressId").equals(id).delete();
    await db.events.where("addressId").equals(id).delete();
  });
}

export async function saveSnapshot(snapshot: PortfolioSnapshot): Promise<void> {
  await db.snapshots.put(snapshot);
}

const MAX_EVENTS = 2000;
const HISTORY_KEEP_MS = 180 * 86_400_000;

/**
 * Saves the result of one refresh in one go: the latest snapshot, a point for the value chart
 * (only when every network loaded, so a failed network never draws a fake crash) and the new activity.
 */
export async function saveRefresh(snapshot: PortfolioSnapshot, events: ActivityEvent[], now = Date.now()): Promise<void> {
  await db.transaction("rw", [db.snapshots, db.history, db.events], async () => {
    await db.snapshots.put(snapshot);

    if (snapshot.errors.length === 0) {
      const last = await db.history
        .where("[addressId+ts]")
        .between([snapshot.addressId, Dexie.minKey], [snapshot.addressId, Dexie.maxKey])
        .last();
      if (shouldRecordPoint(last, now, snapshot.totalUsd)) {
        await db.history.add({ addressId: snapshot.addressId, ts: now, totalUsd: snapshot.totalUsd });
      }
    }
    await db.history.where("ts").below(now - HISTORY_KEEP_MS).delete();

    if (events.length > 0) {
      await db.events.bulkPut(events);
      const count = await db.events.count();
      if (count > MAX_EVENTS) {
        const oldest = await db.events.orderBy("ts").limit(count - MAX_EVENTS).primaryKeys();
        await db.events.bulkDelete(oldest);
      }
    }
  });
}

/* ---------------------------- Backup ---------------------------- */

/**
 * What a backup contains: the followed addresses. Loaded balances are not
 * saved (they are re-read from the blockchain), and neither are API keys or
 * the PIN, so a backup file is safe to keep in cloud storage.
 */
export async function exportAllData(): Promise<string> {
  const watchAddresses = await db.watchAddresses.toArray();
  return JSON.stringify(
    { app: BACKUP_APP, format: 3, exportedAt: new Date().toISOString(), data: { watchAddresses } },
    null,
    2,
  );
}

/** Every backup file carries this marker so a wrong file is recognised. */
export const BACKUP_APP = "loupe";
export const isBackupApp = (value: unknown): boolean => value === BACKUP_APP;

export type ImportResult = { ok: true; count: number } | { ok: false; error: string };

/** Replaces the followed addresses with the ones in a backup made by exportAllData(). */
export async function importAllData(json: string): Promise<ImportResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: "not-json" };
  }
  const file = parsed as { app?: unknown; data?: { watchAddresses?: unknown } };
  if (!file || !isBackupApp(file.app) || typeof file.data !== "object" || file.data === null) {
    return { ok: false, error: "not-loupe-backup" };
  }
  const rows = file.data.watchAddresses;
  if (
    !Array.isArray(rows) ||
    !rows.every(
      (r) =>
        r &&
        typeof r.id === "string" &&
        typeof r.address === "string" &&
        typeof r.label === "string" &&
        (r.kind === "evm" || r.kind === "solana") &&
        Array.isArray(r.chains),
    )
  ) {
    return { ok: false, error: "bad-table:watchAddresses" };
  }
  await db.transaction("rw", [db.watchAddresses, db.snapshots, db.history, db.events], async () => {
    await db.watchAddresses.clear();
    await db.snapshots.clear();
    await db.history.clear();
    await db.events.clear();
    await db.watchAddresses.bulkAdd(rows as WatchAddress[]);
  });
  return { ok: true, count: rows.length };
}
