import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
let handler: (url: string, opts?: { timeoutMs?: number }, body?: { method?: string }) => unknown = () => ({});

vi.mock("@/services/http", () => {
  class HttpError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  const run = async (url: string, opts?: { timeoutMs?: number }, body?: { method?: string }) => {
    calls.push(url);
    const out = handler(url, opts, body);
    if (out instanceof Error) throw out;
    return out;
  };
  return { HttpError, getJson: run, postJson: (url: string, body: { method?: string }, opts?: { timeoutMs?: number }) => run(url, opts, body) };
});

import { HttpError } from "@/services/http";
import { fetchEvmWallet, testBlockscoutKey } from "@/services/blockscout";
import { fetchMarket } from "@/services/dexscreener";
import { fetchSolanaWallet, FALLBACK_SOLANA_RPCS, LOUPE_SOLANA_RPC, isAllowedRpcUrl } from "@/services/solana";

const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const who = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";

beforeEach(() => {
  calls.length = 0;
});

describe("big wallets on the free public Blockscout sites", () => {
  const page1 = {
    items: [{ token: { address_hash: USDC, decimals: "6", symbol: "USDC", name: "USD Coin", exchange_rate: "1" }, value: "5000000" }],
    next_page_params: { id: "1", fiat_value: "5" },
  };
  it("keeps the biggest holdings when the second page is too slow", async () => {
    handler = (url) => {
      if (url.includes("/tokens") && url.includes("fiat_value")) return new Error("The operation was aborted");
      if (url.includes("/tokens")) return page1;
      return { coin_balance: "1000000000000000000", exchange_rate: "2000" };
    };
    const wallet = await fetchEvmWallet("ethereum", who);
    expect(wallet.tokens).toHaveLength(1);
    expect(wallet.nativeAmount).toBe(1);
    expect(calls.some((u) => u.includes("fiat_value"))).toBe(true);
  });
  it("still fails when even the first page cannot be read", async () => {
    handler = (url) => (url.includes("/tokens") ? new HttpError(503, "HTTP 503") : { coin_balance: "0" });
    await expect(fetchEvmWallet("ethereum", who)).rejects.toThrow("HTTP 503");
  });
  it("gives the second page less time than the first", async () => {
    const timeouts: (number | undefined)[] = [];
    handler = (url, opts) => {
      if (url.includes("/tokens")) {
        timeouts.push(opts?.timeoutMs);
        return url.includes("fiat_value") ? { items: [] } : page1;
      }
      return { coin_balance: "0" };
    };
    await fetchEvmWallet("base", who);
    expect(timeouts).toEqual([25000, 12000]);
  });
});

describe("prices from DexScreener", () => {
  const pair = (address: string) => ({
    chainId: "ethereum",
    baseToken: { address, name: "T", symbol: "T" },
    quoteToken: { address: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2" },
    priceUsd: "2",
    liquidity: { usd: 1000 },
    pairCreatedAt: 1,
  });
  const addresses = Array.from({ length: 65 }, (_, i) => `0x${(i + 1).toString(16).padStart(40, "0")}`);
  it("loses only the failed batch, not everything", async () => {
    let n = 0;
    handler = (url) => {
      n++;
      if (n === 2) return new HttpError(500, "HTTP 500");
      const first = decodeURIComponent(url.split("/tokens/")[1]).split(",")[0];
      return { pairs: [pair(first)] };
    };
    const result = await fetchMarket("ethereum", addresses);
    expect(n).toBe(3); // 65 addresses = 3 batches
    expect(result.size).toBe(2);
  });
  it("reports a real outage when every batch fails", async () => {
    handler = () => new HttpError(503, "HTTP 503");
    await expect(fetchMarket("ethereum", addresses)).rejects.toThrow("HTTP 503");
  });
});

describe("Solana providers", () => {
  const goodAnswer = (method: string) => {
    if (method === "getBalance") return { result: { value: 2_000_000_000 } };
    return { result: { value: [] } };
  };
  it("tries the next free provider when the first one refuses (HTTP 403)", async () => {
    handler = (url, _opts, body) => {
      if (url === LOUPE_SOLANA_RPC) return new HttpError(502, "HTTP 502");
      if (url === FALLBACK_SOLANA_RPCS[0]) return new HttpError(403, "HTTP 403");
      return goodAnswer(body?.method ?? "");
    };
    const wallet = await fetchSolanaWallet("So11111111111111111111111111111111111111112");
    expect(wallet.nativeAmount).toBe(2);
    expect(calls.slice(0, 3).filter((u, i) => u === [LOUPE_SOLANA_RPC, FALLBACK_SOLANA_RPCS[0], FALLBACK_SOLANA_RPCS[1]][i])).toHaveLength(3);
  });
  it("does not silently switch away from a provider the user chose", async () => {
    handler = () => new HttpError(403, "HTTP 403");
    await expect(fetchSolanaWallet("So11111111111111111111111111111111111111112", "https://mainnet.helius-rpc.com/?api-key=x")).rejects.toThrow("HTTP 403");
    expect(calls.every((u) => u.includes("helius-rpc.com"))).toBe(true);
  });
  it("asks the Loupe server first and uses it when it answers", async () => {
    handler = (_url, _opts, body) => goodAnswer(body?.method ?? "");
    await fetchSolanaWallet("So11111111111111111111111111111111111111112");
    expect(calls[0]).toBe(LOUPE_SOLANA_RPC);
    expect(calls.every((u) => u === LOUPE_SOLANA_RPC)).toBe(true);
  });
  it("allows the free public providers and nothing unknown", () => {
    for (const url of [LOUPE_SOLANA_RPC, ...FALLBACK_SOLANA_RPCS]) expect(isAllowedRpcUrl(url)).toBe(true);
    expect(isAllowedRpcUrl("https://example.com")).toBe(false);
  });
});

describe("where Ethereum-style data is read from", () => {
  const tokens = { items: [], next_page_params: null };
  const answer = (url: string) => (url.includes("/tokens") ? tokens : { coin_balance: "1000000000000000000", exchange_rate: "2000" });

  it("asks the Loupe server first", async () => {
    handler = (url) => answer(url);
    const wallet = await fetchEvmWallet("ethereum", who);
    expect(wallet.nativeAmount).toBe(1);
    expect(calls.every((u) => u.startsWith("https://updates.nettfreedaily.xyz/api/blockscout/1/api/v2/addresses/"))).toBe(true);
  });
  it("uses the free public website when the Loupe server is down or has no key", async () => {
    handler = (url) => (url.startsWith("https://updates.nettfreedaily.xyz") ? new HttpError(503, "HTTP 503") : answer(url));
    const wallet = await fetchEvmWallet("base", who);
    expect(wallet.nativeAmount).toBe(1);
    expect(calls[0].startsWith("https://updates.nettfreedaily.xyz/api/blockscout/8453/")).toBe(true);
    expect(calls.some((u) => u.startsWith("https://base.blockscout.com/api/v2/addresses/"))).toBe(true);
  });
  it("has only the Loupe server for BNB Chain, and reports its answer", async () => {
    handler = () => new HttpError(503, "HTTP 503");
    await expect(fetchEvmWallet("bsc", who)).rejects.toMatchObject({ status: 503 });
    expect(calls.every((u) => u.startsWith("https://updates.nettfreedaily.xyz/"))).toBe(true);
  });
  it("goes straight to Blockscout with the person's own key, never through the Loupe server", async () => {
    handler = (url) => answer(url);
    await fetchEvmWallet("bsc", who, "proapi_mine");
    expect(calls.every((u) => u.startsWith("https://api.blockscout.com/56/api/v2/addresses/") && u.includes("apikey=proapi_mine"))).toBe(true);
  });
  it("the test button says which source answered", async () => {
    handler = (url) => (url.startsWith("https://updates.nettfreedaily.xyz") ? new HttpError(503, "HTTP 503") : answer(url));
    await expect(testBlockscoutKey()).resolves.toBe("Blockscout (public)");
    handler = (url) => answer(url);
    await expect(testBlockscoutKey()).resolves.toBe("Loupe server");
    await expect(testBlockscoutKey("k")).resolves.toBe("Blockscout");
  });
});
