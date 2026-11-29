import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { addWatchAddress, db, deleteWatchAddress, exportAllData, importAllData, saveRefresh } from "@/lib/db";
import type { ActivityEvent, PortfolioSnapshot } from "@/types";

const T0 = Date.UTC(2026, 10, 7, 12);
const snapshot = (addressId: string, totalUsd: number, errors: PortfolioSnapshot["errors"] = []): PortfolioSnapshot => ({
  addressId,
  fetchedAt: new Date(T0).toISOString(),
  holdings: [],
  totalUsd,
  errors,
});
const event = (addressId: string, ts: number, i: number): ActivityEvent => ({
  id: `ev${addressId}${i}`,
  addressId,
  ts,
  kind: "bought",
  chain: "ethereum",
  tokenAddress: null,
  symbol: "ETH",
  name: "Ethereum",
  amount: 1,
  usd: 100,
});

beforeEach(async () => {
  await Promise.all([db.watchAddresses.clear(), db.snapshots.clear(), db.history.clear(), db.events.clear()]);
});

describe("database (v4)", () => {
  it("saves a snapshot, a history point and events together", async () => {
    await saveRefresh(snapshot("a", 1000), [event("a", T0, 1)], T0);
    expect(await db.snapshots.get("a")).toBeDefined();
    expect(await db.history.count()).toBe(1);
    expect(await db.events.count()).toBe(1);
  });
  it("does not draw a point when a network failed to load", async () => {
    await saveRefresh(snapshot("a", 0, [{ chain: "ethereum", code: "network" }]), [], T0);
    expect(await db.history.count()).toBe(0);
    expect(await db.snapshots.get("a")).toBeDefined();
  });
  it("keeps the history small (no new point for tiny, quick changes)", async () => {
    await saveRefresh(snapshot("a", 1000), [], T0);
    await saveRefresh(snapshot("a", 1001), [], T0 + 6 * 60_000);
    expect(await db.history.count()).toBe(1);
    await saveRefresh(snapshot("a", 1200), [], T0 + 12 * 60_000);
    expect(await db.history.count()).toBe(2);
  });
  it("forgets history older than 180 days", async () => {
    await db.history.add({ addressId: "a", ts: T0 - 200 * 86_400_000, totalUsd: 5 });
    await saveRefresh(snapshot("a", 1000), [], T0);
    expect(await db.history.count()).toBe(1);
  });
  it("keeps at most 2000 events, dropping the oldest", async () => {
    const many = Array.from({ length: 2005 }, (_, i) => event("a", T0 + i, i));
    await saveRefresh(snapshot("a", 1), many, T0);
    expect(await db.events.count()).toBe(2000);
    expect(await db.events.orderBy("ts").first()).toMatchObject({ ts: T0 + 5 });
  });
  it("deleting a wallet deletes its history and activity too", async () => {
    const a = await addWatchAddress({ label: "A", address: "0x" + "a".repeat(40), kind: "evm", chains: ["ethereum"] });
    const b = await addWatchAddress({ label: "B", address: "0x" + "b".repeat(40), kind: "evm", chains: ["ethereum"] });
    await saveRefresh(snapshot(a.id, 10), [event(a.id, T0, 1)], T0);
    await saveRefresh(snapshot(b.id, 20), [event(b.id, T0, 2)], T0);
    await deleteWatchAddress(a.id);
    expect(await db.history.count()).toBe(1);
    expect(await db.events.count()).toBe(1);
    expect(await db.snapshots.get(a.id)).toBeUndefined();
  });
  it("restoring a backup resets history and activity", async () => {
    const a = await addWatchAddress({ label: "A", address: "0x" + "a".repeat(40), kind: "evm", chains: ["ethereum"] });
    await saveRefresh(snapshot(a.id, 10), [event(a.id, T0, 1)], T0);
    const backup = await exportAllData();
    const result = await importAllData(backup);
    expect(result).toEqual({ ok: true, count: 1 });
    expect(await db.history.count()).toBe(0);
    expect(await db.events.count()).toBe(0);
    expect(await db.watchAddresses.count()).toBe(1);
  });
});
