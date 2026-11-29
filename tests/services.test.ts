import { describe, expect, it } from "vitest";
import { detectAddressKind, normalizeAddress } from "@/lib/chains";
import { parseAddressInfo, parseTokenBalances, scaleAmount } from "@/services/blockscout";
import { parseTokenAccounts } from "@/services/solana";
import { parsePairs } from "@/services/dexscreener";
import { assessEvmToken, assessSolanaToken, parseRugCheck } from "@/services/safety";
import { loadPortfolio, type PortfolioDeps } from "@/services/portfolio";
import type { WatchAddress } from "@/types";

const NOW = Date.UTC(2026, 10, 5);

describe("address detection", () => {
  it("recognises Ethereum-style and Solana addresses", () => {
    expect(detectAddressKind("0xd8da6bf26964af9d7eed9e03e53415d37aa96045")).toBe("evm");
    expect(detectAddressKind("  0xD8DA6BF26964AF9D7EED9E03E53415D37AA96045 ")).toBe("evm");
    expect(detectAddressKind("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM")).toBe("solana");
  });
  it("rejects things that are not addresses", () => {
    for (const bad of ["", "hello", "0x123", "0xZZda6bf26964af9d7eed9e03e53415d37aa96045", "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq"]) {
      expect(detectAddressKind(bad)).toBeNull();
    }
  });
  it("lowercases only Ethereum-style addresses", () => {
    expect(normalizeAddress("0xABCDEFabcdefABCDEFabcdefABCDEFabcdefABCD", "evm")).toBe("0xabcdefabcdefabcdefabcdefabcdefabcdefabcd");
    expect(normalizeAddress(" AbC ", "solana")).toBe("AbC");
  });
});

describe("Blockscout parsing", () => {
  it("scales raw amounts by decimals", () => {
    expect(scaleAmount("1500000000000000000", 18)).toBe(1.5);
    expect(scaleAmount("2500000", 6)).toBe(2.5);
    expect(scaleAmount(null, 18)).toBe(0);
  });
  it("reads coin balance and price", () => {
    expect(parseAddressInfo({ coin_balance: "2000000000000000000", exchange_rate: "3000.5" })).toEqual({ nativeAmount: 2, nativePriceUsd: 3000.5 });
    expect(parseAddressInfo({ coin_balance: null, exchange_rate: null })).toEqual({ nativeAmount: 0, nativePriceUsd: null });
    expect(parseAddressInfo(null)).toEqual({ nativeAmount: 0, nativePriceUsd: null });
  });
  it("reads token balances and the next page", () => {
    const parsed = parseTokenBalances({
      items: [
        { token: { address_hash: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: "6", name: "USD Coin", symbol: "USDC", exchange_rate: "1.0", type: "ERC-20" }, value: "2500000" },
        { token: { address_hash: "0xdead", decimals: null, name: null, symbol: null, exchange_rate: null }, value: "1000000000000000000" },
        { token: { address_hash: "0xzero", decimals: "18", symbol: "ZERO" }, value: "0" },
        { token: {}, value: "5" },
      ],
      next_page_params: { value: "10", fiat_value: null, items_count: 50 },
    });
    expect(parsed.tokens).toHaveLength(2);
    expect(parsed.tokens[0]).toMatchObject({ address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", symbol: "USDC", amount: 2.5, priceUsd: 1 });
    expect(parsed.tokens[1]).toMatchObject({ symbol: "???", amount: 1, priceUsd: null });
    expect(parsed.nextPage).toEqual({ value: "10", fiat_value: "null", items_count: "50" });
    expect(parseTokenBalances({ items: [], next_page_params: null }).nextPage).toBeNull();
    expect(parseTokenBalances(undefined).tokens).toEqual([]);
  });
});

describe("Solana parsing", () => {
  const account = (mint: string, ui: string, decimals: number) => ({
    account: { data: { parsed: { info: { mint, tokenAmount: { uiAmountString: ui, decimals } } } } },
  });
  it("adds up accounts of the same token across both token programs and skips empty ones", () => {
    const tokens = parseTokenAccounts(
      { value: [account("MintA", "10.5", 6), account("MintB", "0", 9)] },
      { value: [account("MintA", "4.5", 6), account("MintC", "1", 0)] },
    );
    expect(tokens).toEqual([
      { mint: "MintA", amount: 15, decimals: 6 },
      { mint: "MintC", amount: 1, decimals: 0 },
    ]);
  });
});

describe("DexScreener parsing", () => {
  const pair = (chainId: string, base: string, price: string, liq: number, created: number) => ({
    chainId,
    baseToken: { address: base, symbol: "TKN", name: "Token" },
    quoteToken: { address: "0xquote" },
    priceUsd: price,
    liquidity: { usd: liq },
    pairCreatedAt: created,
  });
  it("uses the price of the deepest pool, adds up liquidity and finds the oldest pool", () => {
    const map = parsePairs(
      {
        pairs: [
          pair("ethereum", "0xAAA", "2.0", 1000, 5000),
          pair("ethereum", "0xaaa", "1.5", 9000, 2000),
          pair("base", "0xaaa", "9.9", 99999, 1000), // other network: ignored
        ],
      },
      "ethereum",
    );
    expect(map.get("0xaaa")).toMatchObject({ priceUsd: 1.5, liquidityUsd: 10000, oldestPoolAt: 2000 });
  });
  it("copes with no pairs", () => {
    expect(parsePairs({ pairs: null }, "solana").size).toBe(0);
    expect(parsePairs(undefined, "solana").size).toBe(0);
  });
});

const market = (liquidityUsd: number, ageHours = 1000) => ({ symbol: "T", name: "T", priceUsd: 1, liquidityUsd, oldestPoolAt: NOW - ageHours * 3_600_000 });

describe("EVM token safety", () => {
  it("flags a honeypot as danger with the reasons", () => {
    const risk = assessEvmToken({ is_honeypot: "1", cannot_sell_all: "1", sell_tax: "0.99", buy_tax: "0.02", is_open_source: "0", holder_count: "31" }, market(3000, 7), NOW);
    expect(risk.level).toBe("danger");
    const codes = risk.reasons.map((r) => r.code);
    expect(codes).toEqual(expect.arrayContaining(["honeypot", "cannotSellAll", "highTax", "notOpenSource", "fewHolders", "lowLiquidity", "newPool"]));
    expect(risk.reasons.find((r) => r.code === "highTax")).toMatchObject({ level: "danger", params: { buy: 2, sell: 99 } });
  });
  it("calls a clean, liquid, established token safe", () => {
    const risk = assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "0", buy_tax: "0", sell_tax: "0", holder_count: "5000" }, market(2_000_000), NOW);
    expect(risk).toEqual({ level: "safe", reasons: [] });
  });
  it("cautions about a small tax, mintable supply and thin liquidity", () => {
    const risk = assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "1", buy_tax: "0.06", sell_tax: "0.06", holder_count: "900" }, market(15_000), NOW);
    expect(risk.level).toBe("caution");
    expect(risk.reasons.every((r) => r.level === "caution")).toBe(true);
  });
  it("says 'unknown' when there is no safety data, 'danger' if liquidity is tiny", () => {
    expect(assessEvmToken(undefined, market(500_000), NOW).level).toBe("unknown");
    expect(assessEvmToken(undefined, market(900), NOW).level).toBe("danger");
    expect(assessEvmToken(undefined, undefined, NOW).reasons.map((r) => r.code)).toEqual(["noLiquidity", "noSafetyData"]);
  });
  it("does not scare people about GoPlus-trusted tokens", () => {
    const risk = assessEvmToken({ trust_list: "1", is_mintable: "1", is_proxy: "1" }, market(300_000_000), NOW);
    expect(risk.level).toBe("safe");
  });
});

describe("Solana token safety", () => {
  it("turns RugCheck findings into reasons and a danger level", () => {
    const rug = parseRugCheck({
      score_normalised: 78,
      rugged: false,
      lpLockedPct: 0,
      risks: [
        { name: "Mint Authority still enabled", level: "danger" },
        { name: "Mutable metadata", level: "warn" },
        { name: "Something informational", level: "info" },
      ],
    });
    const risk = assessSolanaToken(rug, market(4100, 5), NOW);
    expect(risk.level).toBe("danger");
    expect(risk.reasons.map((r) => r.code)).toEqual(expect.arrayContaining(["lowLiquidity", "newPool", "rugcheckFlag"]));
    expect(risk.reasons.filter((r) => r.code === "rugcheckFlag")).toHaveLength(2);
  });
  it("is safe with no flags and healthy liquidity", () => {
    expect(assessSolanaToken(parseRugCheck({ score_normalised: 3, risks: [] }), market(5_000_000), NOW)).toEqual({ level: "safe", reasons: [] });
  });
  it("is unknown when RugCheck does not know the token", () => {
    expect(assessSolanaToken(null, market(5_000_000), NOW).level).toBe("unknown");
  });
});

/* ------------------- whole-wallet loading with pretend services ------------------- */

const evmAddress: WatchAddress = { id: "a", label: "w", address: "0xabc", kind: "evm", chains: ["ethereum", "base"], createdAt: "" };
const baseDeps = (over: Partial<PortfolioDeps> = {}): PortfolioDeps => ({
  now: () => NOW,
  fetchEvmWallet: async (chain) =>
    chain === "ethereum"
      ? {
          nativeAmount: 2,
          nativePriceUsd: 3000,
          tokens: [
            { address: "0xusdc", symbol: "USDC", name: "USD Coin", decimals: 6, amount: 1000, priceUsd: null },
            { address: "0xscam", symbol: "SCAM", name: "Scam", decimals: 18, amount: 1_000_000, priceUsd: null },
          ],
        }
      : { nativeAmount: 0, nativePriceUsd: null, tokens: [] },
  fetchSolanaWallet: async () => ({ nativeAmount: 10, tokens: [{ mint: "MintX", amount: 100, decimals: 6 }] }),
  fetchMarket: async (chain, addresses) => {
    const m = new Map();
    for (const a of addresses) {
      const k = chain === "solana" ? a : a.toLowerCase();
      if (k === "0xusdc") m.set(k, { symbol: "USDC", name: "USD Coin", priceUsd: 1, liquidityUsd: 900_000_000, oldestPoolAt: NOW - 9e9 });
      if (k === "0xscam") m.set(k, { symbol: "SCAM", name: "Scam", priceUsd: 0.01, liquidityUsd: 800, oldestPoolAt: NOW - 3_600_000 });
      if (k === "MintX") m.set(k, { symbol: "MX", name: "Mint X", priceUsd: 2, liquidityUsd: 100_000, oldestPoolAt: NOW - 9e9 });
      if (k === "so11111111111111111111111111111111111111112" || k === "So11111111111111111111111111111111111111112") m.set(k, { symbol: "SOL", name: "Solana", priceUsd: 150, liquidityUsd: 1e9, oldestPoolAt: null });
    }
    return m;
  },
  fetchGoPlus: async () => new Map([["0xusdc", { is_honeypot: "0", is_open_source: "1", buy_tax: "0", sell_tax: "0", holder_count: "1000000" }], ["0xscam", { is_honeypot: "1", sell_tax: "1" }]]),
  fetchRugCheck: async () => parseRugCheck({ score_normalised: 5, risks: [] }),
  ...over,
});

describe("loading a whole wallet", () => {
  it("computes values, total and safety for an Ethereum-style wallet", async () => {
    const snap = await loadPortfolio(evmAddress, { blockscoutKey: "k" }, baseDeps());
    expect(snap.errors).toEqual([]);
    const bySymbol = Object.fromEntries(snap.holdings.map((h) => [h.symbol, h]));
    expect(bySymbol.ETH.valueUsd).toBe(6000);
    expect(bySymbol.USDC.risk.level).toBe("safe");
    expect(bySymbol.SCAM.risk.level).toBe("danger");
    expect(bySymbol.SCAM.risk.reasons.map((r) => r.code)).toContain("honeypot");
    expect(snap.totalUsd).toBeCloseTo(6000 + 1000 + 10000, 6);
    expect(snap.holdings.map((h) => h.symbol)).toEqual(["SCAM", "ETH", "USDC"]); // biggest value first
    expect(snap.fetchedAt).toBe(new Date(NOW).toISOString());
  });
  it("works without any key on networks that have a free public source", async () => {
    const keys: (string | undefined)[] = [];
    const deps = baseDeps({
      fetchEvmWallet: async (chain, _address, key) => {
        keys.push(key);
        return chain === "ethereum" ? { nativeAmount: 1, nativePriceUsd: 3000, tokens: [] } : { nativeAmount: 0, nativePriceUsd: null, tokens: [] };
      },
    });
    const snap = await loadPortfolio(evmAddress, {}, deps);
    expect(snap.errors).toEqual([]);
    expect(snap.holdings.map((h) => h.symbol)).toEqual(["ETH"]);
    expect(keys).toEqual([undefined, undefined]);
  });
  it("asks for a key only for BNB Chain when the Loupe server has none, and still loads the rest", async () => {
    const mixed: WatchAddress = { ...evmAddress, chains: ["ethereum", "bsc"] };
    const deps = baseDeps({
      fetchEvmWallet: async (chain) => {
        if (chain === "bsc") throw Object.assign(new Error("HTTP 503"), { status: 503 });
        return { nativeAmount: 1, nativePriceUsd: 3000, tokens: [] };
      },
    });
    const snap = await loadPortfolio(mixed, {}, deps);
    expect(snap.holdings.length).toBeGreaterThan(0);
    expect(snap.errors).toEqual([{ chain: "bsc", code: "noKey" }]);
  });
  it("does not call a busy ordinary network a missing key", async () => {
    const deps = baseDeps({ fetchEvmWallet: async () => { throw Object.assign(new Error("HTTP 503"), { status: 503 }); } });
    const snap = await loadPortfolio(evmAddress, {}, deps);
    expect(snap.errors.map((e) => e.code)).toEqual(["network", "network"]);
  });
  it("uses the key for every network when one is saved", async () => {
    const keys: (string | undefined)[] = [];
    const deps = baseDeps({
      fetchEvmWallet: async (_chain, _address, key) => {
        keys.push(key);
        return { nativeAmount: 0, nativePriceUsd: null, tokens: [] };
      },
    });
    await loadPortfolio({ ...evmAddress, chains: ["ethereum", "bsc"] }, { blockscoutKey: " secret " }, deps);
    expect(keys).toEqual(["secret", "secret"]);
  });
  it("does not blame a missing key when a free public source says 403", async () => {
    const deps = baseDeps({ fetchEvmWallet: async () => { throw Object.assign(new Error("HTTP 403"), { status: 403 }); } });
    const snap = await loadPortfolio(evmAddress, {}, deps);
    expect(snap.errors.map((e) => e.code)).toEqual(["network", "network"]);
  });
  it("keeps going when one network fails, and explains why", async () => {
    const deps = baseDeps({
      fetchEvmWallet: async (chain) => {
        if (chain === "base") throw Object.assign(new Error("HTTP 429"), { status: 429 });
        return { nativeAmount: 1, nativePriceUsd: 3000, tokens: [] };
      },
    });
    const snap = await loadPortfolio(evmAddress, { blockscoutKey: "k" }, deps);
    expect(snap.holdings.map((h) => h.symbol)).toEqual(["ETH"]);
    expect(snap.errors).toEqual([{ chain: "base", code: "rateLimited" }]);
  });
  it("reports a rejected key", async () => {
    const deps = baseDeps({ fetchEvmWallet: async () => { throw Object.assign(new Error("HTTP 401"), { status: 401 }); } });
    const snap = await loadPortfolio(evmAddress, { blockscoutKey: "bad" }, deps);
    expect(snap.errors.map((e) => e.code)).toEqual(["badKey", "badKey"]);
  });
  it("still shows balances when the safety service is down (tokens stay 'not checked')", async () => {
    const deps = baseDeps({ fetchGoPlus: async () => { throw new Error("down"); } });
    const snap = await loadPortfolio(evmAddress, { blockscoutKey: "k" }, deps);
    const usdc = snap.holdings.find((h) => h.symbol === "USDC")!;
    expect(usdc.valueUsd).toBe(1000);
    expect(usdc.risk.level).toBe("unknown");
  });
  it("loads a Solana wallet with SOL price from the wrapped-SOL pool", async () => {
    const sol: WatchAddress = { ...evmAddress, kind: "solana", address: "9Wz", chains: ["solana"] };
    const snap = await loadPortfolio(sol, {}, baseDeps());
    expect(snap.errors).toEqual([]);
    expect(snap.holdings.map((h) => h.symbol).sort()).toEqual(["MX", "SOL"]);
    expect(snap.totalUsd).toBeCloseTo(10 * 150 + 100 * 2, 6);
  });
  it("reports a Solana network problem without crashing", async () => {
    const sol: WatchAddress = { ...evmAddress, kind: "solana", address: "9Wz", chains: ["solana"] };
    const snap = await loadPortfolio(sol, {}, baseDeps({ fetchSolanaWallet: async () => { throw new Error("boom"); } }));
    expect(snap.errors).toEqual([{ chain: "solana", code: "network", message: "boom" }]);
  });
});
