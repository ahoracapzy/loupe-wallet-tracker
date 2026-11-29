import { CHAINS, detectAddressKind, normalizeAddress } from "@/lib/chains";
import { cleanText } from "@/lib/text";
import type { ChainId, RiskAssessment } from "@/types";
import { fetchMarket as realFetchMarket, type MarketInfo } from "./dexscreener";
import {
  assessEvmToken,
  assessSolanaToken,
  fetchGoPlus as realFetchGoPlus,
  fetchRugCheck as realFetchRugCheck,
  type GoPlusToken,
} from "./safety";

/** Token Checker: a safety report for any token, without needing a wallet. */
export interface TokenReport {
  chain: ChainId;
  address: string;
  found: boolean;
  symbol: string;
  name: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  poolAgeHours: number | null;
  risk: RiskAssessment;
  facts: {
    holders: number | null;
    buyTaxPct: number | null;
    sellTaxPct: number | null;
    openSource: boolean | null;
    lpLockedPct: number | null;
  };
}

export interface CheckerDeps {
  fetchMarket: typeof realFetchMarket;
  fetchGoPlus: typeof realFetchGoPlus;
  fetchRugCheck: typeof realFetchRugCheck;
  now: () => number;
}

export const realCheckerDeps: CheckerDeps = {
  fetchMarket: realFetchMarket,
  fetchGoPlus: realFetchGoPlus,
  fetchRugCheck: realFetchRugCheck,
  now: () => Date.now(),
};

const numberOf = (token: GoPlusToken | undefined, name: string): number | null => {
  const raw = token?.[name];
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

export class InvalidAddressError extends Error {
  constructor() {
    super("invalidAddress");
    this.name = "InvalidAddressError";
  }
}

export async function checkToken(chain: ChainId, rawAddress: string, deps: CheckerDeps = realCheckerDeps): Promise<TokenReport> {
  const wantedKind = chain === "solana" ? "solana" : "evm";
  if (detectAddressKind(rawAddress) !== wantedKind) throw new InvalidAddressError();
  const address = normalizeAddress(rawAddress, wantedKind);
  const now = deps.now();

  const markets = await deps.fetchMarket(chain, [address]);
  const market: MarketInfo | undefined = markets.get(address);

  let risk: RiskAssessment;
  let goplus: GoPlusToken | undefined;
  let lpLockedPct: number | null = null;
  let hasSecurityData = false;

  if (chain === "solana") {
    const rug = await deps.fetchRugCheck(address);
    hasSecurityData = rug !== null;
    lpLockedPct = rug?.lpLockedPct ?? null;
    risk = assessSolanaToken(rug, market, now);
  } else {
    try {
      goplus = (await deps.fetchGoPlus(CHAINS[chain].evmId!, [address])).get(address);
    } catch {
      goplus = undefined; // the safety service is down: the report says "not checked"
    }
    hasSecurityData = goplus !== undefined;
    risk = assessEvmToken(goplus, market, now);
  }

  const buyTax = numberOf(goplus, "buy_tax");
  const sellTax = numberOf(goplus, "sell_tax");
  const openSourceRaw = goplus?.is_open_source;
  return {
    chain,
    address,
    found: market !== undefined || hasSecurityData,
    symbol: cleanText(market?.symbol ?? String(goplus?.token_symbol ?? ""), 16) || "???",
    name: cleanText(market?.name ?? String(goplus?.token_name ?? ""), 40),
    priceUsd: market?.priceUsd ?? null,
    liquidityUsd: market ? market.liquidityUsd : null,
    poolAgeHours: market?.oldestPoolAt ? Math.max(0, Math.floor((now - market.oldestPoolAt) / 3_600_000)) : null,
    risk,
    facts: {
      holders: numberOf(goplus, "holder_count"),
      buyTaxPct: buyTax === null ? null : Math.round(buyTax * 1000) / 10,
      sellTaxPct: sellTax === null ? null : Math.round(sellTax * 1000) / 10,
      openSource: openSourceRaw === undefined ? null : String(openSourceRaw) === "1",
      lpLockedPct,
    },
  };
}
