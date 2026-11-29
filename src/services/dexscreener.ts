import { CHAINS } from "@/lib/chains";
import type { ChainId } from "@/types";
import { getJson } from "./http";
import { WRAPPED_SOL } from "./solana";

/**
 * Prices and liquidity from DexScreener (free, no key).
 * Docs: https://docs.dexscreener.com/api/reference
 */
export const DEXSCREENER_BASE = "https://api.dexscreener.com";

export interface MarketInfo {
  symbol: string;
  name: string;
  priceUsd: number | null;
  /** Total liquidity (money sitting in trading pools) across this token's pools on the network. */
  liquidityUsd: number;
  /** When the oldest pool was created, in milliseconds since 1970. */
  oldestPoolAt: number | null;
}

/** The wrapped version of each network's own coin; its price is the coin's price. */
export const WRAPPED_NATIVE: Record<ChainId, string> = {
  ethereum: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  base: "0x4200000000000000000000000000000000000006",
  arbitrum: "0x82af49447d8a07e3bd95bd0d56f35241523fbab1",
  optimism: "0x4200000000000000000000000000000000000006",
  polygon: "0x0d500b1d8e8ef31e21c99d1db9a6444d3adf1270",
  bsc: "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",
  solana: WRAPPED_SOL,
};

interface RawPair {
  chainId?: string;
  baseToken?: { address?: string; name?: string; symbol?: string };
  quoteToken?: { address?: string };
  priceUsd?: string | null;
  liquidity?: { usd?: number | null } | null;
  pairCreatedAt?: number | null;
}

const key = (chain: ChainId, address: string) => (chain === "solana" ? address : address.toLowerCase());

/**
 * Groups the answer of GET /latest/dex/tokens/{addresses} by token.
 * The price comes from the pool with the most liquidity (the most trustworthy one).
 */
export function parsePairs(json: unknown, chain: ChainId): Map<string, MarketInfo> {
  const pairs = ((json ?? {}) as { pairs?: RawPair[] | null }).pairs ?? [];
  const best = new Map<string, { liquidity: number; info: MarketInfo }>();
  const totals = new Map<string, { liquidity: number; oldest: number | null }>();

  for (const pair of pairs) {
    if (pair.chainId !== CHAINS[chain].dexscreenerId) continue;
    const base = pair.baseToken?.address;
    if (!base) continue;
    const id = key(chain, base);
    const liquidity = Math.max(0, pair.liquidity?.usd ?? 0);
    const price = pair.priceUsd ? Number(pair.priceUsd) : NaN;

    const total = totals.get(id) ?? { liquidity: 0, oldest: null };
    total.liquidity += liquidity;
    if (pair.pairCreatedAt && (total.oldest === null || pair.pairCreatedAt < total.oldest)) total.oldest = pair.pairCreatedAt;
    totals.set(id, total);

    const current = best.get(id);
    if (!current || liquidity > current.liquidity) {
      best.set(id, {
        liquidity,
        info: {
          symbol: pair.baseToken?.symbol?.trim() || "???",
          name: pair.baseToken?.name?.trim() || pair.baseToken?.symbol?.trim() || "Unknown token",
          priceUsd: Number.isFinite(price) && price > 0 ? price : null,
          liquidityUsd: 0,
          oldestPoolAt: null,
        },
      });
    }
  }
  const result = new Map<string, MarketInfo>();
  for (const [id, { info }] of best) {
    const total = totals.get(id)!;
    result.set(id, { ...info, liquidityUsd: total.liquidity, oldestPoolAt: total.oldest });
  }
  return result;
}

/** Looks up price and liquidity for any number of tokens (30 per request). */
export async function fetchMarket(chain: ChainId, tokenAddresses: string[]): Promise<Map<string, MarketInfo>> {
  const unique = [...new Set(tokenAddresses.map((a) => key(chain, a)))];
  const result = new Map<string, MarketInfo>();
  let failed = 0;
  let chunks = 0;
  let lastError: unknown;
  for (let i = 0; i < unique.length; i += 30) {
    chunks++;
    try {
      const json = await getJson(`${DEXSCREENER_BASE}/latest/dex/tokens/${unique.slice(i, i + 30).join(",")}`, { minGapMs: 300 });
      for (const [id, info] of parsePairs(json, chain)) result.set(id, info);
    } catch (error) {
      failed++;
      lastError = error;
    }
  }
  // Some batches failing only means a few prices are missing. Everything failing is a real outage.
  if (chunks > 0 && failed === chunks) throw lastError;
  return result;
}
