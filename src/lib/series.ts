import type { HistoryPoint } from "@/types";

export interface SeriesPoint {
  ts: number;
  total: number;
}

/**
 * Adds up the followed wallets over time for the dashboard chart.
 * Each wallet keeps its last known value between its own refreshes. The chart starts once
 * EVERY selected wallet has at least one point, so adding a wallet later never looks like a jump in value.
 */
export function buildTotalSeries(
  history: HistoryPoint[],
  addressIds: string[],
  range: { from: number; to: number },
  maxPoints = 140,
): SeriesPoint[] {
  const wanted = new Set(addressIds);
  if (wanted.size === 0) return [];
  const points = history.filter((p) => wanted.has(p.addressId)).sort((a, b) => a.ts - b.ts);

  const latest = new Map<string, number>();
  const out: SeriesPoint[] = [];
  for (const point of points) {
    latest.set(point.addressId, point.totalUsd);
    if (latest.size < wanted.size) continue;
    if (point.ts < range.from || point.ts > range.to) continue;
    let total = 0;
    for (const value of latest.values()) total += value;
    const last = out[out.length - 1];
    if (last && last.ts === point.ts) last.total = total;
    else out.push({ ts: point.ts, total });
  }

  if (out.length <= maxPoints) return out;
  const step = Math.ceil(out.length / maxPoints);
  const thinned = out.filter((_, i) => i % step === 0);
  const final = out[out.length - 1];
  if (thinned[thinned.length - 1] !== final) thinned.push(final);
  return thinned;
}

/**
 * Keeps the history small: a new point is saved when the last one is an hour old,
 * or when the value moved by at least 0.5% (and at least 5 minutes have passed).
 */
export function shouldRecordPoint(last: { ts: number; totalUsd: number } | undefined, ts: number, totalUsd: number): boolean {
  if (!last) return true;
  const age = ts - last.ts;
  if (age >= 60 * 60_000) return true;
  if (age < 5 * 60_000) return false;
  if (last.totalUsd <= 0) return totalUsd > 0;
  return Math.abs(totalUsd - last.totalUsd) / last.totalUsd >= 0.005;
}
