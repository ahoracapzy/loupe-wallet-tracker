import { CHAINS, shortAddress } from "@/lib/chains";
import * as engine from "@/lib/engine";
import type { AppSettings, ChainId, Holding, PortfolioSnapshot, WatchAddress } from "@/types";
import { fetchMarket as realFetchMarket, WRAPPED_NATIVE, type MarketInfo } from "./dexscreener";
import { fetchEvmWallet as realFetchEvmWallet, hasPublicSource } from "./blockscout";
import { fetchSolanaWallet as realFetchSolanaWallet } from "./solana";
import {
  assessEvmToken,
  assessSolanaToken,
  fetchGoPlus as realFetchGoPlus,
  fetchRugCheck as realFetchRugCheck,
  NOT_CHECKED,
} from "./safety";

/** The outside world, as a list of replaceable parts (so tests can use pretend data). */
export interface PortfolioDeps {
  fetchEvmWallet: typeof realFetchEvmWallet;
  fetchSolanaWallet: typeof realFetchSolanaWallet;
  fetchMarket: typeof realFetchMarket;
  fetchGoPlus: typeof realFetchGoPlus;
  fetchRugCheck: typeof realFetchRugCheck;
  now: () => number;
}

export const realDeps: PortfolioDeps = {
  fetchEvmWallet: realFetchEvmWallet,
  fetchSolanaWallet: realFetchSolanaWallet,
  fetchMarket: realFetchMarket,
  fetchGoPlus: realFetchGoPlus,
  fetchRugCheck: realFetchRugCheck,
  now: () => Date.now(),
};

/** How many of the biggest tokens per network get a safety check (keeps free services happy). */
const MAX_SAFETY_CHECKS = 12;

const poolAgeHours = (market: MarketInfo | undefined, now: number): number | null =>
  market?.oldestPoolAt ? Math.max(0, Math.floor((now - market.oldestPoolAt) / 3_600_000)) : null;

const keyOf = (chain: ChainId, address: string) => (chain === "solana" ? address : address.toLowerCase());

function errorCode(error: unknown, usedKey = false, chain?: ChainId): { code: string; message?: string } {
  const status = (error as { status?: number })?.status;
  // The Loupe server answers 503 when it has no key for this network (and there is no free public source).
  if (status === 503 && !usedKey && chain && !hasPublicSource(chain)) return { code: "noKey" };
  if ((status === 401 || status === 403) && usedKey) return { code: "badKey" };
  if (status === 429) return { code: "rateLimited" };
  return { code: "network", message: error instanceof Error ? error.message : String(error) };
}

/** Fills in prices/liquidity, picks the biggest tokens and runs the safety checks. */
async function enrichEvm(chain: ChainId, holdings: Holding[], deps: PortfolioDeps): Promise<Holding[]> {
  const now = deps.now();
  const tokens = holdings.filter((h) => h.tokenAddress);
  const market = await deps.fetchMarket(chain, [WRAPPED_NATIVE[chain], ...tokens.map((h) => h.tokenAddress!)]);
  const nativeMarket = market.get(keyOf(chain, WRAPPED_NATIVE[chain]));

  const priced = holdings.map((h): Holding => {
    if (!h.tokenAddress) {
      const price = h.priceUsd ?? nativeMarket?.priceUsd ?? null;
      return { ...h, priceUsd: price, valueUsd: price === null ? null : price * h.amount };
    }
    const info = market.get(keyOf(chain, h.tokenAddress));
    const price = info?.priceUsd ?? h.priceUsd;
    return {
      ...h,
      symbol: h.symbol !== "???" ? h.symbol : info?.symbol ?? h.symbol,
      priceUsd: price,
      valueUsd: price === null ? null : price * h.amount,
      liquidityUsd: info?.liquidityUsd ?? null,
      poolAgeHours: poolAgeHours(info, now),
    };
  });

  const toCheck = priced
    .filter((h) => h.tokenAddress)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .filter((h) => (h.valueUsd ?? 0) >= 1)
    .slice(0, MAX_SAFETY_CHECKS);
  let goplus = new Map<string, Record<string, unknown>>();
  const evmId = CHAINS[chain].evmId;
  if (toCheck.length > 0 && evmId) {
    try {
      goplus = await deps.fetchGoPlus(evmId, toCheck.map((h) => h.tokenAddress!));
    } catch {
      /* safety service unavailable: those tokens stay "not checked" */
    }
  }
  const checked = new Set(toCheck.map((h) => h.tokenAddress));
  return priced.map((h) =>
    h.tokenAddress && checked.has(h.tokenAddress)
      ? { ...h, risk: assessEvmToken(goplus.get(h.tokenAddress), market.get(keyOf(chain, h.tokenAddress)), now) }
      : h,
  );
}

async function loadEvmChain(chain: ChainId, address: string, key: string | undefined, deps: PortfolioDeps): Promise<Holding[]> {
  const wallet = await deps.fetchEvmWallet(chain, address, key);
  const holdings: Holding[] = [];
  if (wallet.nativeAmount > 0) {
    holdings.push({
      chain,
      tokenAddress: null,
      symbol: CHAINS[chain].nativeSymbol,
      name: CHAINS[chain].name,
      amount: wallet.nativeAmount,
      priceUsd: wallet.nativePriceUsd,
      valueUsd: null,
      liquidityUsd: null,
      poolAgeHours: null,
      risk: NOT_CHECKED,
    });
  }
  for (const t of wallet.tokens) {
    holdings.push({
      chain,
      tokenAddress: t.address,
      symbol: t.symbol,
      name: t.name,
      amount: t.amount,
      priceUsd: t.priceUsd,
      valueUsd: null,
      liquidityUsd: null,
      poolAgeHours: null,
      risk: NOT_CHECKED,
    });
  }
  return enrichEvm(chain, holdings, deps);
}

async function loadSolana(address: string, rpcUrl: string | undefined, deps: PortfolioDeps): Promise<Holding[]> {
  const now = deps.now();
  const wallet = await deps.fetchSolanaWallet(address, rpcUrl);
  const wrapped = WRAPPED_NATIVE.solana;
  const market = await deps.fetchMarket("solana", [wrapped, ...wallet.tokens.map((t) => t.mint)]);
  const solPrice = market.get(wrapped)?.priceUsd ?? null;

  const holdings: Holding[] = [];
  if (wallet.nativeAmount > 0) {
    holdings.push({
      chain: "solana",
      tokenAddress: null,
      symbol: "SOL",
      name: "Solana",
      amount: wallet.nativeAmount,
      priceUsd: solPrice,
      valueUsd: solPrice === null ? null : solPrice * wallet.nativeAmount,
      liquidityUsd: null,
      poolAgeHours: null,
      risk: NOT_CHECKED,
    });
  }
  for (const t of wallet.tokens) {
    const info = market.get(t.mint);
    const price = info?.priceUsd ?? null;
    holdings.push({
      chain: "solana",
      tokenAddress: t.mint,
      symbol: info?.symbol ?? "???",
      name: info?.name ?? shortAddress(t.mint),
      amount: t.amount,
      priceUsd: price,
      valueUsd: price === null ? null : price * t.amount,
      liquidityUsd: info?.liquidityUsd ?? null,
      poolAgeHours: poolAgeHours(info, now),
      risk: NOT_CHECKED,
    });
  }

  const toCheck = holdings
    .filter((h) => h.tokenAddress && (h.valueUsd ?? 0) >= 1)
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
    .slice(0, 8);
  const results = new Map<string, Holding["risk"]>();
  for (const h of toCheck) {
    const rug = await deps.fetchRugCheck(h.tokenAddress!);
    results.set(h.tokenAddress!, assessSolanaToken(rug, market.get(h.tokenAddress!), now));
  }
  return holdings.map((h) => (h.tokenAddress && results.has(h.tokenAddress) ? { ...h, risk: results.get(h.tokenAddress)! } : h));
}

/**
 * Loads everything the app shows for one followed address and returns it as a
 * snapshot. A problem on one network never stops the others.
 */
export async function loadPortfolio(
  address: WatchAddress,
  settings: Pick<AppSettings, "blockscoutKey" | "solanaRpcUrl">,
  deps: PortfolioDeps = realDeps,
): Promise<PortfolioSnapshot> {
  const holdings: Holding[] = [];
  const errors: PortfolioSnapshot["errors"] = [];

  if (address.kind === "solana") {
    try {
      holdings.push(...(await loadSolana(address.address, settings.solanaRpcUrl?.trim() || undefined, deps)));
    } catch (error) {
      errors.push({ chain: "solana", ...errorCode(error) });
    }
  } else {
    // With the person's own key we use Blockscout's PRO API. Otherwise: the Loupe server, then free public websites.
    const key = settings.blockscoutKey?.trim() || undefined;
    for (const chain of address.chains) {
      try {
        holdings.push(...(await loadEvmChain(chain, address.address, key, deps)));
      } catch (error) {
        errors.push({ chain, ...errorCode(error, key !== undefined, chain) });
      }
    }
  }

  holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));
  // The C++ engine does the money math: total = sum of (amount x price).
  const priced = holdings.filter((h) => h.priceUsd !== null);
  const totalUsd = await engine.dotProduct(
    priced.map((h) => h.amount),
    priced.map((h) => h.priceUsd as number),
  );

  return { addressId: address.id, fetchedAt: new Date(deps.now()).toISOString(), holdings, totalUsd, errors };
}
