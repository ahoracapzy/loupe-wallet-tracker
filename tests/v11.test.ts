import { describe, expect, it } from "vitest";
import { cleanText } from "@/lib/text";
import { csvCell, toCsv } from "@/lib/csv";
import { buildTotalSeries, shouldRecordPoint } from "@/lib/series";
import { detectChanges, keepLastGoodData, MIN_EVENT_USD } from "@/services/changes";
import { alertConfig, evaluateAlerts } from "@/services/alerts";
import { checkToken, InvalidAddressError, type CheckerDeps } from "@/services/checker";
import { isAllowedRpcUrl } from "@/services/solana";
import { blockscoutUrl, hasPublicSource, proxyUrl } from "@/services/blockscout";
import type { ChainId, Holding, PortfolioSnapshot } from "@/types";

const NOW = Date.UTC(2026, 10, 7, 12);
const SAFE = { level: "safe", reasons: [] } as Holding["risk"];
const DANGER = { level: "danger", reasons: [{ code: "honeypot", level: "danger" }] } as Holding["risk"];

function hold(over: Partial<Holding> & { symbol: string; amount: number }): Holding {
  const price = over.priceUsd === undefined ? 10 : over.priceUsd;
  return {
    chain: "ethereum",
    tokenAddress: `0x${over.symbol.toLowerCase().padEnd(40, "0")}`,
    name: over.symbol,
    priceUsd: price,
    valueUsd: price === null ? null : price * over.amount,
    liquidityUsd: 1e6,
    poolAgeHours: 1000,
    risk: SAFE,
    ...over,
  };
}
function snap(holdings: Holding[], errors: PortfolioSnapshot["errors"] = []): PortfolioSnapshot {
  return {
    addressId: "w1",
    fetchedAt: new Date(NOW).toISOString(),
    holdings,
    totalUsd: holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0),
    errors,
  };
}
let n = 0;
const id = () => `e${++n}`;

describe("cleanText", () => {
  it("removes hidden and direction-changing characters and long text", () => {
    expect(cleanText("AB\u202Ec\u200Bd\u0007")).toBe("ABcd");
    expect(cleanText("  a   b  ")).toBe("a b");
    expect(cleanText("x".repeat(50), 10)).toBe(`${"x".repeat(10)}…`);
    expect(cleanText(null)).toBe("");
  });
});

describe("csv", () => {
  it("quotes commas, quotes and new lines", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(Number.NaN)).toBe("");
  });
  it("neutralises spreadsheet formulas in text but not in numbers", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell(-5)).toBe("-5");
  });
  it("starts with a byte-order mark and ends with a new line", () => {
    const out = toCsv([["a", "b"], [1, 2]]);
    expect(out.startsWith("\uFEFF")).toBe(true);
    expect(out).toBe("\uFEFFa,b\r\n1,2\r\n");
  });
});

describe("value history", () => {
  const h = (addressId: string, ts: number, totalUsd: number) => ({ addressId, ts, totalUsd });
  it("adds wallets up with their last known value and starts when every wallet has data", () => {
    const history = [h("a", 1, 100), h("a", 2, 110), h("b", 3, 50), h("a", 4, 120), h("b", 5, 40)];
    const series = buildTotalSeries(history, ["a", "b"], { from: 0, to: 10 });
    expect(series).toEqual([
      { ts: 3, total: 160 },
      { ts: 4, total: 170 },
      { ts: 5, total: 160 },
    ]);
  });
  it("respects the time range and ignores other wallets", () => {
    const history = [h("a", 1, 10), h("a", 5, 20), h("a", 9, 30), h("zzz", 5, 999)];
    expect(buildTotalSeries(history, ["a"], { from: 4, to: 8 })).toEqual([{ ts: 5, total: 20 }]);
    expect(buildTotalSeries(history, [], { from: 0, to: 10 })).toEqual([]);
  });
  it("thins long series but keeps the last point", () => {
    const history = Array.from({ length: 1000 }, (_, i) => h("a", i + 1, i));
    const series = buildTotalSeries(history, ["a"], { from: 0, to: 5000 }, 100);
    expect(series.length).toBeLessThanOrEqual(101);
    expect(series[series.length - 1]).toEqual({ ts: 1000, total: 999 });
  });
  it("saves a new point only when worth it", () => {
    const last = { ts: NOW, totalUsd: 1000 };
    expect(shouldRecordPoint(undefined, NOW, 1)).toBe(true);
    expect(shouldRecordPoint(last, NOW + 60_000, 2000)).toBe(false); // too soon
    expect(shouldRecordPoint(last, NOW + 10 * 60_000, 1001)).toBe(false); // tiny move
    expect(shouldRecordPoint(last, NOW + 10 * 60_000, 1100)).toBe(true); // 10% move
    expect(shouldRecordPoint(last, NOW + 61 * 60_000, 1000)).toBe(true); // an hour passed
  });
});

describe("detectChanges", () => {
  it("creates nothing on the first load", () => {
    expect(detectChanges(undefined, snap([hold({ symbol: "AAA", amount: 100 })]), NOW, id)).toEqual([]);
  });
  it("sees buys, sells, new positions and closed positions with estimated value", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 }), hold({ symbol: "BBB", amount: 50 }), hold({ symbol: "CCC", amount: 10 })]);
    const next = snap([hold({ symbol: "AAA", amount: 150 }), hold({ symbol: "BBB", amount: 20 }), hold({ symbol: "DDD", amount: 7 })]);
    const events = detectChanges(prev, next, NOW, id);
    const by = (s: string) => events.find((e) => e.symbol === s);
    expect(by("AAA")).toMatchObject({ kind: "bought", amount: 50, usd: 500 });
    expect(by("BBB")).toMatchObject({ kind: "sold", amount: -30, usd: 300 });
    expect(by("CCC")).toMatchObject({ kind: "closed", amount: -10, usd: 100 });
    expect(by("DDD")).toMatchObject({ kind: "opened", amount: 7, usd: 70 });
    expect(events).toHaveLength(4);
  });
  it("ignores rounding noise, dust and unpriced tokens", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 1000 }), hold({ symbol: "SPAM", amount: 1, priceUsd: null })]);
    const next = snap([
      hold({ symbol: "AAA", amount: 1002 }), // +0.2%
      hold({ symbol: "SPAM", amount: 5, priceUsd: null }),
      hold({ symbol: "DUST", amount: 1, priceUsd: MIN_EVENT_USD / 2 }),
    ]);
    expect(detectChanges(prev, next, NOW, id)).toEqual([]);
  });
  it("never reports a network that failed to load as sold", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 }), hold({ symbol: "BASE", amount: 100, chain: "base" as ChainId })]);
    const next = snap([hold({ symbol: "AAA", amount: 100 })], [{ chain: "base", code: "network" }]);
    expect(detectChanges(prev, next, NOW, id)).toEqual([]);
  });
  it("warns once about a newly dangerous token worth real money", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 })]);
    const risky = hold({ symbol: "RUG", amount: 100, risk: DANGER }); // $1000
    const next = snap([hold({ symbol: "AAA", amount: 100 }), risky]);
    const first = detectChanges(prev, next, NOW, id).filter((e) => e.kind === "risk");
    expect(first).toHaveLength(1);
    expect(detectChanges(next, next, NOW, id)).toEqual([]);
    const spam = snap([hold({ symbol: "AAA", amount: 100 }), hold({ symbol: "AIRDROP", amount: 1, priceUsd: 2, risk: DANGER })]);
    expect(detectChanges(prev, spam, NOW, id).filter((e) => e.kind === "risk")).toEqual([]);
  });
  it("cleans hostile token names", () => {
    const prev = snap([]);
    const next = snap([hold({ symbol: "A\u202EB", amount: 100, name: "x".repeat(100) })]);
    const [event] = detectChanges(prev, next, NOW, id);
    expect(event.symbol).toBe("AB");
    expect(event.name.length).toBeLessThanOrEqual(41);
  });
  it("keeps the last good data when everything failed", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 })]);
    const failed = { ...snap([], [{ chain: "ethereum" as ChainId, code: "network" }]), fetchedAt: "later" };
    const kept = keepLastGoodData(prev, failed);
    expect(kept.holdings).toHaveLength(1);
    expect(kept.fetchedAt).toBe(prev.fetchedAt);
    expect(kept.errors).toHaveLength(1);
    expect(keepLastGoodData(undefined, failed)).toBe(failed);
  });
});

describe("alerts", () => {
  const config = { enabled: true, bigMovePct: 5, tradeMinUsd: 1000, risk: true };
  it("reads settings with safe defaults", () => {
    expect(alertConfig({})).toEqual({ enabled: false, bigMovePct: 5, tradeMinUsd: 1000, risk: true });
    expect(alertConfig({ notificationsOn: true, alertBigMovePct: -3, alertTradeMinUsd: Number.NaN, alertRisk: false })).toEqual({
      enabled: true,
      bigMovePct: 5,
      tradeMinUsd: 1000,
      risk: false,
    });
  });
  it("sends nothing when notifications are off", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 })]);
    const next = snap([hold({ symbol: "AAA", amount: 1000 })]);
    const events = detectChanges(prev, next, NOW, id);
    expect(evaluateAlerts({ label: "W", prev, next, events, config: { ...config, enabled: false } })).toEqual([]);
  });
  it("notifies about big trades only, and about a big move in value", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 }), hold({ symbol: "BBB", amount: 100 })]);
    const next = snap([hold({ symbol: "AAA", amount: 300 }), hold({ symbol: "BBB", amount: 101 })]); // +$2000 and +$10
    const events = detectChanges(prev, next, NOW, id);
    const notices = evaluateAlerts({ label: "Whale", prev, next, events, config });
    expect(notices.filter((x) => x.code === "bought")).toHaveLength(1);
    expect(notices.find((x) => x.code === "bought")?.params).toMatchObject({ wallet: "Whale", symbol: "AAA", usd: 2000 });
    expect(notices.some((x) => x.code === "bigUp")).toBe(true);
  });
  it("does not call a failed load a crash in value", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 })]);
    const next = snap([], [{ chain: "ethereum", code: "network" }]);
    expect(evaluateAlerts({ label: "W", prev, next, events: [], config })).toEqual([]);
  });
  it("uses one risk warning instead of a risk warning plus a buy notice", () => {
    const prev = snap([hold({ symbol: "AAA", amount: 100 })]);
    const next = snap([hold({ symbol: "AAA", amount: 100 }), hold({ symbol: "RUG", amount: 500, risk: DANGER })]);
    const events = detectChanges(prev, next, NOW, id);
    const notices = evaluateAlerts({ label: "W", prev, next, events, config: { ...config, bigMovePct: 0 } });
    expect(notices.map((x) => x.code)).toEqual(["risk"]);
  });
  it("never sends more than a few notices at once", () => {
    const prev = snap([]);
    const next = snap(Array.from({ length: 10 }, (_, i) => hold({ symbol: `T${i}`, amount: 1000 })));
    const events = detectChanges(prev, next, NOW, id);
    expect(evaluateAlerts({ label: "W", prev: snap([hold({ symbol: "Z", amount: 1 })]), next, events, config }).length).toBeLessThanOrEqual(4);
  });
});

describe("token checker", () => {
  const evmToken = "0x6982508145454ce325ddbe47a25d4ec3d2311933";
  const market = new Map([[evmToken, { symbol: "PEPE", name: "Pepe", priceUsd: 0.000012, liquidityUsd: 5_000_000, oldestPoolAt: NOW - 400 * 3_600_000 }]]);
  const deps = (over: Partial<CheckerDeps> = {}): CheckerDeps => ({
    fetchMarket: async () => market,
    fetchGoPlus: async () => new Map([[evmToken, { is_honeypot: "0", buy_tax: "0", sell_tax: "0.03", holder_count: "250000", is_open_source: "1", token_symbol: "PEPE" }]]),
    fetchRugCheck: async () => null,
    now: () => NOW,
    ...over,
  });
  it("builds a report for an Ethereum-style token", async () => {
    const report = await checkToken("ethereum", evmToken.toUpperCase().replace("0X", "0x"), deps());
    expect(report).toMatchObject({ found: true, symbol: "PEPE", priceUsd: 0.000012, poolAgeHours: 400 });
    expect(report.facts).toMatchObject({ holders: 250000, buyTaxPct: 0, sellTaxPct: 3, openSource: true });
    expect(report.risk.level).toBe("safe");
  });
  it("flags a honeypot", async () => {
    const report = await checkToken(
      "ethereum",
      evmToken,
      deps({ fetchGoPlus: async () => new Map([[evmToken, { is_honeypot: "1", buy_tax: "0.01", sell_tax: "0.99" }]]) }),
    );
    expect(report.risk.level).toBe("danger");
    expect(report.risk.reasons.some((r) => r.code === "honeypot")).toBe(true);
  });
  it("still answers when the safety service is down", async () => {
    const report = await checkToken("ethereum", evmToken, deps({ fetchGoPlus: async () => Promise.reject(new Error("down")) }));
    expect(report.found).toBe(true);
    expect(report.risk.level).toBe("unknown");
  });
  it("says 'not found' when nobody knows the token", async () => {
    const report = await checkToken("ethereum", evmToken, deps({ fetchMarket: async () => new Map(), fetchGoPlus: async () => new Map() }));
    expect(report.found).toBe(false);
  });
  it("rejects an address from the wrong network type", async () => {
    await expect(checkToken("ethereum", "So11111111111111111111111111111111111111112", deps())).rejects.toBeInstanceOf(InvalidAddressError);
    await expect(checkToken("solana", evmToken, deps())).rejects.toBeInstanceOf(InvalidAddressError);
    await expect(checkToken("ethereum", "hello", deps())).rejects.toBeInstanceOf(InvalidAddressError);
  });
  it("checks a Solana token with RugCheck", async () => {
    const mint = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
    const report = await checkToken(
      "solana",
      mint,
      deps({
        fetchMarket: async () => new Map([[mint, { symbol: "BONK", name: "Bonk", priceUsd: 0.00002, liquidityUsd: 9_000_000, oldestPoolAt: NOW - 9000 * 3_600_000 }]]),
        fetchRugCheck: async () => ({ score: 5, rugged: false, lpLockedPct: 100, risks: [] }),
      }),
    );
    expect(report).toMatchObject({ found: true, symbol: "BONK" });
    expect(report.facts.lpLockedPct).toBe(100);
    expect(report.risk.level).toBe("safe");
  });
});

describe("Solana provider allow-list", () => {
  it("accepts the default and known providers, and refuses everything else", () => {
    expect(isAllowedRpcUrl("https://api.mainnet-beta.solana.com")).toBe(true);
    expect(isAllowedRpcUrl("https://mainnet.helius-rpc.com/?api-key=abc")).toBe(true);
    expect(isAllowedRpcUrl("https://my-node.solana-mainnet.quiknode.pro/token/")).toBe(true);
    expect(isAllowedRpcUrl("http://mainnet.helius-rpc.com")).toBe(false);
    expect(isAllowedRpcUrl("https://evil.example.com/helius-rpc.com")).toBe(false);
    expect(isAllowedRpcUrl("https://helius-rpc.com.evil.com")).toBe(false);
    expect(isAllowedRpcUrl("not a url")).toBe(false);
  });
});

describe("Blockscout addresses", () => {
  const who = "0x28c6c06298d514db089934071355e5743bf21d60";
  it("uses the free public website of each network when there is no key", () => {
    expect(blockscoutUrl("ethereum", `/addresses/${who}`, undefined)).toBe(`https://eth.blockscout.com/api/v2/addresses/${who}`);
    expect(blockscoutUrl("base", `/addresses/${who}/tokens`, undefined, { type: "ERC-20" })).toBe(
      `https://base.blockscout.com/api/v2/addresses/${who}/tokens?type=ERC-20`,
    );
    for (const chain of ["ethereum", "base", "arbitrum", "optimism", "polygon"] as const) expect(hasPublicSource(chain)).toBe(true);
    expect(hasPublicSource("bsc")).toBe(false);
    expect(() => blockscoutUrl("bsc", "/addresses/x", undefined)).toThrow();
  });
  it("builds the address of a request to the Loupe server", () => {
    expect(proxyUrl("arbitrum", `/addresses/${who}/tokens`, { type: "ERC-20", id: "5" })).toBe(
      `https://updates.nettfreedaily.xyz/api/blockscout/42161/api/v2/addresses/${who}/tokens?type=ERC-20&id=5`,
    );
    expect(proxyUrl("bsc", `/addresses/${who}`)).toBe(`https://updates.nettfreedaily.xyz/api/blockscout/56/api/v2/addresses/${who}`);
  });
  it("uses the PRO API with the key when there is one", () => {
    expect(blockscoutUrl("bsc", `/addresses/${who}`, "proapi_x")).toBe(`https://api.blockscout.com/56/api/v2/addresses/${who}?apikey=proapi_x`);
    expect(blockscoutUrl("ethereum", "/addresses/a/tokens", "k", { type: "ERC-20" })).toBe(
      "https://api.blockscout.com/1/api/v2/addresses/a/tokens?type=ERC-20&apikey=k",
    );
  });
});
