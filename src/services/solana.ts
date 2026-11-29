import { LOUPE_API } from "@/lib/config";
import { postJson } from "./http";

/** Reads Solana wallets (balances and tokens) through the Solana JSON-RPC interface. */
export const DEFAULT_SOLANA_RPC = "https://api.mainnet-beta.solana.com";
/** Free public providers, tried in this order when the user has not chosen their own (the first one blocks some networks). */
export const FALLBACK_SOLANA_RPCS = [DEFAULT_SOLANA_RPC, "https://solana-rpc.publicnode.com"];
/** The Loupe server forwards these read-only requests with the project's own provider key. */
export const LOUPE_SOLANA_RPC = `${LOUPE_API}/solana`;

/**
 * The app may only talk to these Solana providers (the same list is in src-tauri/capabilities/default.json).
 * This keeps a mistyped or malicious address from ever receiving requests.
 */
const RPC_PROVIDER_SUFFIXES = ["helius-rpc.com", "quiknode.pro", "alchemy.com", "rpcpool.com", "ankr.com"];

export function isAllowedRpcUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    if (raw.trim() === LOUPE_SOLANA_RPC || FALLBACK_SOLANA_RPCS.includes(raw.trim())) return true;
    return RPC_PROVIDER_SUFFIXES.some((suffix) => url.hostname.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}
export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const WRAPPED_SOL = "So11111111111111111111111111111111111111112";

export interface SolanaTokenBalance {
  mint: string;
  amount: number;
  decimals: number;
}

export interface SolanaWallet {
  nativeAmount: number; // in SOL
  tokens: SolanaTokenBalance[];
}

interface RpcResponse<T> {
  result?: T;
  error?: { code: number; message: string };
}

async function rpc<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T> {
  const response = await postJson<RpcResponse<T>>(rpcUrl, { jsonrpc: "2.0", id: 1, method, params }, { minGapMs: 400 });
  if (response.error || response.result === undefined) {
    throw new Error(response.error?.message ?? "empty response");
  }
  return response.result;
}

interface TokenAccountsResult {
  value?: {
    account?: { data?: { parsed?: { info?: { mint?: string; tokenAmount?: { uiAmount?: number | null; uiAmountString?: string; decimals?: number } } } } };
  }[];
}

/** Turns the answer of getTokenAccountsByOwner into one balance per token (accounts of the same token are added up). */
export function parseTokenAccounts(...results: TokenAccountsResult[]): SolanaTokenBalance[] {
  const byMint = new Map<string, SolanaTokenBalance>();
  for (const result of results) {
    for (const entry of result.value ?? []) {
      const info = entry.account?.data?.parsed?.info;
      const mint = info?.mint;
      if (!mint || !info.tokenAmount) continue;
      const decimals = info.tokenAmount.decimals ?? 0;
      const amount = Number(info.tokenAmount.uiAmountString ?? info.tokenAmount.uiAmount ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      const existing = byMint.get(mint);
      if (existing) existing.amount += amount;
      else byMint.set(mint, { mint, amount, decimals });
    }
  }
  return [...byMint.values()];
}

/** Runs a request on the user's own provider, or walks through the free public ones until one answers. */
async function withProviders<T>(rpcUrl: string | undefined, run: (url: string) => Promise<T>): Promise<T> {
  const urls = rpcUrl ? [rpcUrl] : [LOUPE_SOLANA_RPC, ...FALLBACK_SOLANA_RPCS];
  let last: unknown;
  for (const url of urls) {
    try {
      return await run(url);
    } catch (error) {
      last = error;
    }
  }
  throw last;
}

export function fetchSolanaWallet(address: string, rpcUrl?: string): Promise<SolanaWallet> {
  return withProviders(rpcUrl, (url) => loadSolanaWallet(address, url));
}

async function loadSolanaWallet(address: string, rpcUrl: string): Promise<SolanaWallet> {
  const balance = await rpc<{ value: number }>(rpcUrl, "getBalance", [address]);
  const accounts = async (programId: string) =>
    rpc<TokenAccountsResult>(rpcUrl, "getTokenAccountsByOwner", [address, { programId }, { encoding: "jsonParsed" }]);
  const classic = await accounts(TOKEN_PROGRAM);
  const modern = await accounts(TOKEN_2022_PROGRAM);
  return { nativeAmount: balance.value / 1e9, tokens: parseTokenAccounts(classic, modern) };
}

/** Used by "Test connection" in Settings. */
export async function testSolanaRpc(rpcUrl?: string): Promise<void> {
  await withProviders(rpcUrl, (url) => rpc(url, "getBalance", ["So11111111111111111111111111111111111111112"]));
}
