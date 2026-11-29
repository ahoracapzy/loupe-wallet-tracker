import { cleanText } from "@/lib/text";
import type { ActivityEvent, ChainId, Holding, PortfolioSnapshot } from "@/types";

/**
 * Works out what a followed wallet did between two refreshes by comparing the balances.
 * This is an estimate: the app checks every few minutes, so quick back-and-forth trading in
 * between is not seen, and the value uses the latest known price.
 */
export const MIN_CHANGE_RATIO = 0.005; // ignore moves smaller than 0.5% of the position (rounding, rebasing tokens)
export const MIN_EVENT_USD = 5; //          ignore moves worth less than $5 (dust, network fees)
export const RISK_MIN_USD = 50; //          only warn about dangerous tokens worth at least $50 (airdrop spam is ignored)

export const holdingKey = (item: { chain: ChainId; tokenAddress: string | null }) =>
  `${item.chain}:${item.tokenAddress ?? "native"}`;

export function detectChanges(
  prev: PortfolioSnapshot | undefined,
  next: PortfolioSnapshot,
  now: number,
  makeId: () => string = () => crypto.randomUUID(),
): ActivityEvent[] {
  // The first load has nothing to compare with, so it creates no events.
  if (!prev) return [];

  // A network that failed to load (either time) would look like "everything was sold": skip it.
  const skip = new Set<ChainId>([...prev.errors, ...next.errors].map((e) => e.chain));
  const before = new Map<string, Holding>();
  const after = new Map<string, Holding>();
  for (const h of prev.holdings) if (!skip.has(h.chain)) before.set(holdingKey(h), h);
  for (const h of next.holdings) if (!skip.has(h.chain)) after.set(holdingKey(h), h);

  const events: ActivityEvent[] = [];
  const add = (kind: ActivityEvent["kind"], h: Holding, amount: number, usd: number | null) =>
    events.push({
      id: makeId(),
      addressId: next.addressId,
      ts: now,
      kind,
      chain: h.chain,
      tokenAddress: h.tokenAddress,
      symbol: cleanText(h.symbol, 16) || "???",
      name: cleanText(h.name, 40),
      amount,
      usd,
    });

  for (const [key, now_] of after) {
    const old = before.get(key);
    const price = now_.priceUsd ?? old?.priceUsd ?? null;

    if (!old) {
      const usd = price === null ? null : now_.amount * price;
      if (usd !== null && usd >= MIN_EVENT_USD) add("opened", now_, now_.amount, usd);
    } else {
      const delta = now_.amount - old.amount;
      const tooSmall = old.amount > 0 && Math.abs(delta) / old.amount < MIN_CHANGE_RATIO;
      if (delta !== 0 && !tooSmall) {
        const usd = price === null ? null : Math.abs(delta) * price;
        if (usd !== null && usd >= MIN_EVENT_USD) add(delta > 0 ? "bought" : "sold", now_, delta, usd);
      }
    }

    if (now_.risk.level === "danger" && (now_.valueUsd ?? 0) >= RISK_MIN_USD && old?.risk.level !== "danger") {
      add("risk", now_, now_.amount, now_.valueUsd);
    }
  }

  for (const [key, old] of before) {
    if (after.has(key)) continue;
    const usd = old.priceUsd === null ? null : old.amount * old.priceUsd;
    if (usd !== null && usd >= MIN_EVENT_USD) add("closed", old, -old.amount, usd);
  }
  return events;
}

/**
 * If everything failed to load (for example the internet is down), keep showing the last good data
 * instead of an empty wallet. Only the error list is updated, and "last updated" stays honest.
 */
export function keepLastGoodData(prev: PortfolioSnapshot | undefined, next: PortfolioSnapshot): PortfolioSnapshot {
  if (prev && next.holdings.length === 0 && next.errors.length > 0) return { ...prev, errors: next.errors };
  return next;
}
