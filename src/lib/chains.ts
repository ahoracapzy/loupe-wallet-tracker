import type { AddressKind, ChainId } from "@/types";

export interface ChainInfo {
  id: ChainId;
  name: string;
  /** Numeric chain id (EVM networks). Used by Blockscout and GoPlus. */
  evmId?: number;
  nativeSymbol: string;
  /** Name DexScreener uses for this network. */
  dexscreenerId: string;
  /** Block explorer base URL. */
  explorer: string;
}

export const CHAINS: Record<ChainId, ChainInfo> = {
  ethereum: { id: "ethereum", name: "Ethereum", evmId: 1, nativeSymbol: "ETH", dexscreenerId: "ethereum", explorer: "https://etherscan.io" },
  base: { id: "base", name: "Base", evmId: 8453, nativeSymbol: "ETH", dexscreenerId: "base", explorer: "https://basescan.org" },
  arbitrum: { id: "arbitrum", name: "Arbitrum", evmId: 42161, nativeSymbol: "ETH", dexscreenerId: "arbitrum", explorer: "https://arbiscan.io" },
  optimism: { id: "optimism", name: "Optimism", evmId: 10, nativeSymbol: "ETH", dexscreenerId: "optimism", explorer: "https://optimistic.etherscan.io" },
  polygon: { id: "polygon", name: "Polygon", evmId: 137, nativeSymbol: "POL", dexscreenerId: "polygon", explorer: "https://polygonscan.com" },
  bsc: { id: "bsc", name: "BNB Chain", evmId: 56, nativeSymbol: "BNB", dexscreenerId: "bsc", explorer: "https://bscscan.com" },
  solana: { id: "solana", name: "Solana", nativeSymbol: "SOL", dexscreenerId: "solana", explorer: "https://solscan.io" },
};

export const EVM_CHAINS: ChainId[] = ["ethereum", "base", "arbitrum", "optimism", "polygon", "bsc"];

/** Networks ticked by default when someone adds an Ethereum-style address. */
export const DEFAULT_EVM_CHAINS: ChainId[] = ["ethereum", "base", "arbitrum"];

const EVM_RE = /^0x[0-9a-fA-F]{40}$/;
// Solana addresses are base58 text, 32 to 44 characters (no 0, O, I or l).
const SOLANA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Decide what kind of address someone pasted. Returns null if it is neither. */
export function detectAddressKind(input: string): AddressKind | null {
  const value = input.trim();
  if (EVM_RE.test(value)) return "evm";
  if (SOLANA_RE.test(value)) return "solana";
  return null;
}

/** Tidy an address before saving: EVM addresses are case-insensitive, Solana ones are not. */
export function normalizeAddress(input: string, kind: AddressKind): string {
  const value = input.trim();
  return kind === "evm" ? value.toLowerCase() : value;
}

export function shortAddress(address: string): string {
  return address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

export function explorerAddressUrl(chain: ChainId, address: string): string {
  return chain === "solana"
    ? `${CHAINS.solana.explorer}/account/${address}`
    : `${CHAINS[chain].explorer}/address/${address}`;
}

export function explorerTokenUrl(chain: ChainId, token: string): string {
  return chain === "solana"
    ? `${CHAINS.solana.explorer}/token/${token}`
    : `${CHAINS[chain].explorer}/token/${token}`;
}
