import { CHAINS } from "@/lib/chains";
import { LOUPE_API } from "@/lib/config";
import type { ChainId } from "@/types";
import { getJson } from "./http";

/**
 * Reads Ethereum-style wallets (balances and tokens) from Blockscout.
 * Docs: https://docs.blockscout.com  (free key: https://dev.blockscout.com)
 */
export const BLOCKSCOUT_BASE = "https://api.blockscout.com";

/**
 * Free public Blockscout websites. They answer without any key (a shared limit of about 5 requests
 * per second), so the app works out of the box. Networks missing here (BNB Chain) need a free key.
 */
export const PUBLIC_HOSTS: Partial<Record<ChainId, string>> = {
  ethereum: "https://eth.blockscout.com",
  base: "https://base.blockscout.com",
  arbitrum: "https://arbitrum.blockscout.com",
  optimism: "https://optimism.blockscout.com",
  polygon: "https://polygon.blockscout.com",
};

export const hasPublicSource = (chain: ChainId): boolean => PUBLIC_HOSTS[chain] !== undefined;

export interface EvmTokenBalance {
  address: string; // lowercase contract address
  symbol: string;
  name: string;
  decimals: number;
  amount: number;
  /** Price Blockscout knows about, if any (often missing for small tokens). */
  priceUsd: number | null;
}

export interface EvmWallet {
  nativeAmount: number;
  nativePriceUsd: number | null;
  tokens: EvmTokenBalance[];
}

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** "1500000000000000000" with 18 decimals -> 1.5 */
export function scaleAmount(raw: unknown, decimals: number): number {
  const n = toNumber(raw);
  return n === null ? 0 : n / 10 ** decimals;
}

/** Response of GET /addresses/{address}: the coin balance and the coin's price. */
export function parseAddressInfo(json: unknown): { nativeAmount: number; nativePriceUsd: number | null } {
  const data = (json ?? {}) as { coin_balance?: unknown; exchange_rate?: unknown };
  return { nativeAmount: scaleAmount(data.coin_balance, 18), nativePriceUsd: toNumber(data.exchange_rate) };
}

interface RawTokenItem {
  token?: {
    address_hash?: string;
    address?: string;
    decimals?: string | null;
    name?: string | null;
    symbol?: string | null;
    exchange_rate?: string | null;
    type?: string;
  };
  value?: string;
}

/** Response of GET /addresses/{address}/tokens?type=ERC-20 */
export function parseTokenBalances(json: unknown): { tokens: EvmTokenBalance[]; nextPage: Record<string, string> | null } {
  const data = (json ?? {}) as { items?: RawTokenItem[]; next_page_params?: Record<string, unknown> | null };
  const tokens: EvmTokenBalance[] = [];
  for (const item of data.items ?? []) {
    const token = item.token;
    const address = (token?.address_hash ?? token?.address ?? "").toLowerCase();
    if (!address) continue;
    const decimals = toNumber(token?.decimals) ?? 18;
    const amount = scaleAmount(item.value, decimals);
    if (amount <= 0) continue;
    tokens.push({
      address,
      symbol: token?.symbol?.trim() || "???",
      name: token?.name?.trim() || token?.symbol?.trim() || "Unknown token",
      decimals,
      amount,
      priceUsd: toNumber(token?.exchange_rate),
    });
  }
  const next = data.next_page_params;
  const nextPage = next ? Object.fromEntries(Object.entries(next).map(([k, v]) => [k, String(v)])) : null;
  return { tokens, nextPage };
}

/** With a key: the Blockscout PRO API. Without: the free public website of that network. */
export function blockscoutUrl(chain: ChainId, path: string, key: string | undefined, params: Record<string, string> = {}): string {
  const query = new URLSearchParams(params);
  if (key) {
    query.set("apikey", key);
    return `${BLOCKSCOUT_BASE}/${CHAINS[chain].evmId}/api/v2${path}?${query.toString()}`;
  }
  const host = PUBLIC_HOSTS[chain];
  if (!host) throw new Error(`No free public source for ${chain}`);
  const text = query.toString();
  return `${host}/api/v2${path}${text ? `?${text}` : ""}`;
}

/** Address of a request to the Loupe server (it adds the project's key and keeps answers for a few seconds). */
export function proxyUrl(chain: ChainId, path: string, params: Record<string, string> = {}): string {
  const text = new URLSearchParams(params).toString();
  return `${LOUPE_API}/blockscout/${CHAINS[chain].evmId}/api/v2${path}${text ? `?${text}` : ""}`;
}

type UrlBuilder = (path: string, params?: Record<string, string>) => string;

/** Where to read from, best first: the person's own key, else the Loupe server, then the free public website. */
function sourcesFor(chain: ChainId, key?: string): { name: string; url: UrlBuilder }[] {
  if (key) return [{ name: "Blockscout", url: (path, params) => blockscoutUrl(chain, path, key, params) }];
  const list = [{ name: "Loupe server", url: (path: string, params?: Record<string, string>) => proxyUrl(chain, path, params) }];
  if (hasPublicSource(chain)) {
    list.push({ name: "Blockscout (public)", url: (path, params) => blockscoutUrl(chain, path, undefined, params) });
  }
  return list;
}

async function loadWallet(address: string, url: UrlBuilder): Promise<EvmWallet> {
  const info = parseAddressInfo(await getJson(url(`/addresses/${address}`)));
  const tokens: EvmTokenBalance[] = [];
  let page: Record<string, string> | null = {};
  for (let i = 0; i < 2 && page; i++) {
    try {
      // Page 1 holds the biggest holdings and is required. Page 2 is a bonus: on huge wallets the server
      // can be too slow for it, and that must not make the whole network fail.
      const json = await getJson(url(`/addresses/${address}/tokens`, { type: "ERC-20", ...page }), {
        timeoutMs: i === 0 ? 25000 : 12000,
      });
      const parsed = parseTokenBalances(json);
      tokens.push(...parsed.tokens);
      page = parsed.nextPage;
    } catch (error) {
      if (i === 0) throw error;
      break;
    }
  }
  return { nativeAmount: info.nativeAmount, nativePriceUsd: info.nativePriceUsd, tokens };
}

/** Loads the coin balance and the biggest token balances. Tries each source until one answers. */
export async function fetchEvmWallet(chain: ChainId, address: string, key?: string): Promise<EvmWallet> {
  let last: unknown;
  for (const source of sourcesFor(chain, key)) {
    try {
      return await loadWallet(address, source.url);
    } catch (error) {
      last = error;
    }
  }
  throw last;
}

/** Used by "Test connection" in Settings: reads a well-known public address and says which source answered. */
export async function testBlockscoutKey(key?: string): Promise<string> {
  let last: unknown;
  for (const source of sourcesFor("ethereum", key)) {
    try {
      await getJson(source.url("/addresses/0xd8da6bf26964af9d7eed9e03e53415d37aa96045"));
      return source.name;
    } catch (error) {
      last = error;
    }
  }
  throw last;
}
