import { CHAINS } from "@/lib/chains";
import type { RiskAssessment, RiskLevel, RiskReason } from "@/types";
import { getJson } from "./http";
import type { MarketInfo } from "./dexscreener";

/**
 * Token safety checks. They help you spot common traps, but they are
 * automatic and can be wrong: never treat "Looks OK" as a guarantee.
 *  - Ethereum-style tokens: GoPlus  (https://docs.gopluslabs.io)
 *  - Solana tokens:         RugCheck (https://api.rugcheck.xyz)
 *  - Both: liquidity and pool age from DexScreener.
 */
export const GOPLUS_BASE = "https://api.gopluslabs.io/api/v1";
export const RUGCHECK_BASE = "https://api.rugcheck.xyz/v1";

/** GoPlus answers with "0"/"1" text flags and tax rates as fractions of 1 ("0.05" = 5%). */
export type GoPlusToken = Record<string, unknown>;

const flag = (token: GoPlusToken, name: string) => String(token[name] ?? "") === "1";
const num = (token: GoPlusToken, name: string): number | null => {
  const raw = token[name];
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

export async function fetchGoPlus(evmId: number, addresses: string[]): Promise<Map<string, GoPlusToken>> {
  const result = new Map<string, GoPlusToken>();
  for (let i = 0; i < addresses.length; i += 20) {
    const chunk = addresses.slice(i, i + 20);
    const json = await getJson<{ result?: Record<string, GoPlusToken> | null }>(
      `${GOPLUS_BASE}/token_security/${evmId}?contract_addresses=${chunk.join(",")}`,
      { minGapMs: 700 },
    );
    for (const [address, token] of Object.entries(json.result ?? {})) {
      if (token && Object.keys(token).length > 0) result.set(address.toLowerCase(), token);
    }
  }
  return result;
}

export interface RugCheckSummary {
  score: number | null; // 0 to 100, higher = riskier
  rugged: boolean;
  lpLockedPct: number | null;
  risks: { name: string; level: string }[];
}

export function parseRugCheck(json: unknown): RugCheckSummary | null {
  const data = json as {
    score_normalised?: number;
    rugged?: boolean;
    lpLockedPct?: number | null;
    risks?: { name?: string; level?: string }[] | null;
  } | null;
  if (!data || typeof data !== "object") return null;
  return {
    score: typeof data.score_normalised === "number" ? data.score_normalised : null,
    rugged: data.rugged === true,
    lpLockedPct: typeof data.lpLockedPct === "number" ? data.lpLockedPct : null,
    risks: (data.risks ?? []).filter((r) => r?.name).map((r) => ({ name: String(r.name), level: String(r.level ?? "") })),
  };
}

export async function fetchRugCheck(mint: string): Promise<RugCheckSummary | null> {
  try {
    return parseRugCheck(await getJson(`${RUGCHECK_BASE}/tokens/${mint}/report/summary`, { minGapMs: 1200 }));
  } catch {
    return null; // not every token is known to RugCheck
  }
}

/* ------------------------- Judging the results ------------------------- */

const worst = (reasons: RiskReason[]): RiskLevel =>
  reasons.some((r) => r.level === "danger") ? "danger" : reasons.length > 0 ? "caution" : "safe";

/** Checks that apply to every token, from DexScreener's liquidity and pool age. */
function marketReasons(market: MarketInfo | undefined, now: number): RiskReason[] {
  const reasons: RiskReason[] = [];
  if (!market || market.liquidityUsd <= 0) {
    reasons.push({ code: "noLiquidity", level: "caution" });
    return reasons;
  }
  if (market.liquidityUsd < 5_000) {
    reasons.push({ code: "lowLiquidity", level: "danger", params: { usd: Math.round(market.liquidityUsd) } });
  } else if (market.liquidityUsd < 25_000) {
    reasons.push({ code: "lowLiquidity", level: "caution", params: { usd: Math.round(market.liquidityUsd) } });
  }
  if (market.oldestPoolAt) {
    const hours = Math.floor((now - market.oldestPoolAt) / 3_600_000);
    if (hours < 24) reasons.push({ code: "newPool", level: "caution", params: { hours: Math.max(hours, 0) } });
  }
  return reasons;
}

export function assessEvmToken(goplus: GoPlusToken | undefined, market: MarketInfo | undefined, now = Date.now()): RiskAssessment {
  const reasons = marketReasons(market, now);
  if (!goplus) {
    reasons.push({ code: "noSafetyData", level: "caution" });
    return { level: reasons.some((r) => r.level === "danger") ? "danger" : "unknown", reasons };
  }
  const buyTax = num(goplus, "buy_tax");
  const sellTax = num(goplus, "sell_tax");
  const holders = num(goplus, "holder_count");

  if (flag(goplus, "is_honeypot")) reasons.push({ code: "honeypot", level: "danger" });
  if (flag(goplus, "cannot_sell_all")) reasons.push({ code: "cannotSellAll", level: "danger" });
  if (flag(goplus, "cannot_buy")) reasons.push({ code: "cannotBuy", level: "danger" });
  if (flag(goplus, "hidden_owner") || flag(goplus, "can_take_back_ownership")) reasons.push({ code: "hiddenOwner", level: "danger" });
  if (flag(goplus, "owner_change_balance")) reasons.push({ code: "ownerChangeBalance", level: "danger" });
  if (flag(goplus, "selfdestruct")) reasons.push({ code: "selfDestruct", level: "danger" });

  const maxTax = Math.max(buyTax ?? 0, sellTax ?? 0);
  if (maxTax >= 0.25) {
    reasons.push({ code: "highTax", level: "danger", params: { buy: Math.round((buyTax ?? 0) * 100), sell: Math.round((sellTax ?? 0) * 100) } });
  } else if (maxTax >= 0.05) {
    reasons.push({ code: "highTax", level: "caution", params: { buy: Math.round((buyTax ?? 0) * 100), sell: Math.round((sellTax ?? 0) * 100) } });
  }
  if (flag(goplus, "is_mintable")) reasons.push({ code: "mintable", level: "caution" });
  if (flag(goplus, "transfer_pausable")) reasons.push({ code: "transferPausable", level: "caution" });
  if (flag(goplus, "is_blacklisted")) reasons.push({ code: "blacklist", level: "caution" });
  if (flag(goplus, "trading_cooldown")) reasons.push({ code: "tradingCooldown", level: "caution" });
  if (String(goplus.is_open_source ?? "") === "0") reasons.push({ code: "notOpenSource", level: "caution" });
  if (flag(goplus, "is_proxy")) reasons.push({ code: "proxy", level: "caution" });
  if (holders !== null && holders < 50) reasons.push({ code: "fewHolders", level: "caution", params: { count: holders } });

  // GoPlus's own "trusted token" list (big, well-known tokens): don't scare people about those.
  if (flag(goplus, "trust_list") && !reasons.some((r) => r.level === "danger")) {
    return { level: "safe", reasons: reasons.filter((r) => r.code === "lowLiquidity" || r.code === "newPool") };
  }
  return { level: worst(reasons), reasons };
}

export function assessSolanaToken(rug: RugCheckSummary | null, market: MarketInfo | undefined, now = Date.now()): RiskAssessment {
  const reasons = marketReasons(market, now);
  if (!rug) {
    reasons.push({ code: "noSafetyData", level: "caution" });
    return { level: reasons.some((r) => r.level === "danger") ? "danger" : "unknown", reasons };
  }
  if (rug.rugged) reasons.push({ code: "rugged", level: "danger" });
  for (const risk of rug.risks) {
    const level = risk.level === "danger" ? "danger" : risk.level === "warn" ? "caution" : null;
    if (level) reasons.push({ code: "rugcheckFlag", level, params: { name: risk.name } });
  }
  if (rug.score !== null && rug.score >= 60 && !reasons.some((r) => r.level === "danger")) {
    reasons.push({ code: "rugcheckScore", level: "danger", params: { score: rug.score } });
  }
  return { level: worst(reasons), reasons };
}

export const NOT_CHECKED: RiskAssessment = { level: "unknown", reasons: [] };

export function evmId(chain: keyof typeof CHAINS): number | undefined {
  return CHAINS[chain].evmId;
}
