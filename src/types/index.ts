import type { LanguageCode } from "@/lib/languages";

/** Networks Loupe can read. Add a network by extending src/lib/chains.ts. */
export type ChainId = "ethereum" | "base" | "arbitrum" | "optimism" | "polygon" | "bsc" | "solana";

export type AddressKind = "evm" | "solana";

/** A wallet address the user follows. */
export interface WatchAddress {
  id: string;
  label: string;
  /** EVM addresses are stored lowercase; Solana addresses keep their case. */
  address: string;
  kind: AddressKind;
  /** Networks to read for this address (EVM only; Solana is always just "solana"). */
  chains: ChainId[];
  createdAt: string; // ISO timestamp
}

export type RiskLevel = "safe" | "caution" | "danger" | "unknown";

/** One finding, shown to the user as a translated sentence (see "risk.*" in the locale files). */
export interface RiskReason {
  code: string;
  level: "caution" | "danger";
  params?: Record<string, string | number>;
}

export interface RiskAssessment {
  level: RiskLevel;
  reasons: RiskReason[];
}

/** One token (or the native coin) held by a watched address. */
export interface Holding {
  chain: ChainId;
  /** null = the network's own coin (ETH, SOL, BNB...). */
  tokenAddress: string | null;
  symbol: string;
  name: string;
  amount: number;
  priceUsd: number | null;
  valueUsd: number | null;
  liquidityUsd: number | null;
  /** Hours since the token's first trading pool was created, when known. */
  poolAgeHours: number | null;
  risk: RiskAssessment;
}

/** The last result of loading an address. Stored so the app opens instantly and works offline. */
export interface PortfolioSnapshot {
  addressId: string;
  fetchedAt: string; // ISO timestamp
  holdings: Holding[];
  totalUsd: number;
  /** Per-network problems (for example a missing API key). Empty when everything loaded. */
  errors: { chain: ChainId; code: string; message?: string }[];
}

export type ThemeMode = "dark" | "light";

export interface AppSettings {
  id: "app"; // singleton row
  language: LanguageCode;
  theme: ThemeMode;
  /** Free key from dev.blockscout.com — used to read Ethereum-style networks. */
  blockscoutKey?: string;
  /** Optional custom Solana RPC address. Empty = the public one. */
  solanaRpcUrl?: string;
  /** App-lock PIN (salted hash — the PIN itself is never stored). */
  pinHash?: string;
  pinSalt?: string;
  /** Look for new versions in the background. On unless switched off. */
  autoUpdateCheck?: boolean;
  /** How often followed addresses are re-read while the app is open (minutes). 0 = only when asked. Default 15. */
  refreshMinutes?: number;
  /** Desktop notifications for trades, big moves and risky tokens. Off until the user switches them on. */
  notificationsOn?: boolean;
  /** Notify when a wallet's total value moves by at least this many percent. 0 = off. Default 5. */
  alertBigMovePct?: number;
  /** Notify about buys and sells worth at least this many dollars. 0 = off. Default 1000. */
  alertTradeMinUsd?: number;
  /** Notify when a dangerous token shows up in a followed wallet. Default on. */
  alertRisk?: boolean;
  /** Closing the window keeps the app running in the system tray (needed for alerts). Default off. */
  closeToTray?: boolean;
  /** Privacy mode: blur every amount on screen (for screen sharing and shoulder surfing). Default off. */
  hideAmounts?: boolean;
  /** Ask for the PIN again after this many idle minutes (only when a PIN is set). 0 = never. */
  autoLockMinutes?: number;
}

/** What changed in a followed wallet between two refreshes. */
export type EventKind = "bought" | "opened" | "sold" | "closed" | "risk";

export interface ActivityEvent {
  id: string;
  addressId: string;
  /** When the change was noticed (milliseconds since 1970), not when it happened on the blockchain. */
  ts: number;
  kind: EventKind;
  chain: ChainId;
  tokenAddress: string | null;
  symbol: string;
  name: string;
  /** Change in the amount held (negative = fewer tokens). For "risk" events: the whole amount held. */
  amount: number;
  /** Estimated value of the move in USD; null when no price is known. */
  usd: number | null;
}

/** One point of a wallet's value over time (for the dashboard chart). */
export interface HistoryPoint {
  id?: number;
  addressId: string;
  ts: number;
  totalUsd: number;
}
