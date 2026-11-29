import { db, newId, saveSnapshot, updateSettings } from "@/lib/db";
import { assessEvmToken, assessSolanaToken, NOT_CHECKED } from "@/services/safety";
import type { ActivityEvent, ChainId, EventKind, Holding, HistoryPoint, WatchAddress } from "@/types";

/**
 * Sample data for screenshots and manual testing (made-up wallets and balances). Exists only in development
 * builds (see main.tsx); real users never see it. No internet is used.
 */
const NOW = () => Date.now();
const HOUR = 3_600_000;

function holding(
  chain: ChainId,
  tokenAddress: string | null,
  symbol: string,
  name: string,
  amount: number,
  priceUsd: number | null,
  liquidityUsd: number | null,
  poolAgeHours: number | null,
  risk: Holding["risk"] = NOT_CHECKED,
): Holding {
  return { chain, tokenAddress, symbol, name, amount, priceUsd, valueUsd: priceUsd === null ? null : priceUsd * amount, liquidityUsd, poolAgeHours, risk };
}

const market = (liquidityUsd: number, ageHours: number) => ({
  symbol: "",
  name: "",
  priceUsd: 1,
  liquidityUsd,
  oldestPoolAt: NOW() - ageHours * HOUR,
});

export async function seedDemo(): Promise<void> {
  await Promise.all([db.watchAddresses.clear(), db.snapshots.clear(), db.history.clear(), db.events.clear()]);
  await updateSettings({ blockscoutKey: "demo-key" });

  const whale: WatchAddress = {
    id: newId(),
    label: "Whale 1",
    address: "0x7a16c2e04b3f91d85a6c0e2f4b7d19a35c8e6f02",
    kind: "evm",
    chains: ["ethereum", "base"],
    createdAt: new Date(NOW() - 3 * 86400000).toISOString(),
  };
  const trader: WatchAddress = {
    id: newId(),
    label: "Solana trader",
    address: "5Hq7Ykc3VnS2LpXr9TdWm4eJbA8uZfGxN6oCvB1yQeKt",
    kind: "solana",
    chains: ["solana"],
    createdAt: new Date(NOW() - 2 * 86400000).toISOString(),
  };
  const fresh: WatchAddress = {
    id: newId(),
    label: "New memecoin buyer",
    address: "0x3d8b5f1a90c47e26b1d0a9f35e7c4820bd6a1f94",
    kind: "evm",
    chains: ["bsc"],
    createdAt: new Date(NOW() - 86400000).toISOString(),
  };
  await db.watchAddresses.bulkAdd([whale, trader, fresh]);

  const whaleHoldings: Holding[] = [
    holding("ethereum", null, "ETH", "Ethereum", 1250.4, 3180.25, null, null),
    holding("ethereum", "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", "USDC", "USD Coin", 2_400_000, 1, 310_000_000, 9000,
      assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "0", buy_tax: "0", sell_tax: "0", holder_count: "2200000", trust_list: "1" }, market(310_000_000, 9000))),
    holding("ethereum", "0x6982508145454ce325ddbe47a25d4ec3d2311933", "PEPE", "Pepe", 91_000_000_000, 0.0000124, 41_000_000, 5000,
      assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "0", buy_tax: "0", sell_tax: "0", holder_count: "280000" }, market(41_000_000, 5000))),
    holding("base", null, "ETH", "Base", 42.7, 3180.25, null, null),
    holding("base", "0x532f27101965dd16442e59d40670faf5ebb142e4", "BRETT", "Brett", 3_200_000, 0.118, 8_700_000, 2200,
      assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "0", buy_tax: "0", sell_tax: "0", holder_count: "90000", is_proxy: "0" }, market(8_700_000, 2200))),
    holding("ethereum", "0xdead00000000000000000000000000000000beef", "SAFEMOON2", "SafeMoon 2.0", 880_000_000, 0.00041, 3_400, 7,
      assessEvmToken({ is_honeypot: "1", cannot_sell_all: "1", buy_tax: "0.02", sell_tax: "0.99", is_mintable: "1", hidden_owner: "1", is_open_source: "0", holder_count: "31" }, market(3_400, 7))),
    holding("ethereum", "0x0000000000000000000000000000000000c0ffee", "AIRDROP", "Claim rewards", 1000, 0.002, 200, 30),
  ];
  const traderHoldings: Holding[] = [
    holding("solana", null, "SOL", "Solana", 8400.2, 168.4, null, null),
    holding("solana", "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", "JUP", "Jupiter", 640_000, 0.92, 38_000_000, 6000,
      assessSolanaToken({ score: 4, rugged: false, lpLockedPct: 100, risks: [] }, market(38_000_000, 6000))),
    holding("solana", "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", "BONK", "Bonk", 2_100_000_000, 0.0000241, 21_000_000, 9000,
      assessSolanaToken({ score: 8, rugged: false, lpLockedPct: 100, risks: [{ name: "Mutable metadata", level: "warn" }] }, market(21_000_000, 9000))),
    holding("solana", "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "MOONDOG", "Moon Dog", 55_000_000, 0.0021, 4_100, 5,
      assessSolanaToken({ score: 78, rugged: false, lpLockedPct: 0, risks: [
        { name: "Mint Authority still enabled", level: "danger" },
        { name: "Freeze Authority still enabled", level: "danger" },
        { name: "Large Amount of LP Unlocked", level: "warn" },
      ] }, market(4_100, 5))),
  ];
  const freshHoldings: Holding[] = [
    holding("bsc", null, "BNB", "BNB Chain", 38.1, 612.3, null, null),
    holding("bsc", "0xbad0000000000000000000000000000000000001", "ELONRUG", "Elon Rug", 19_000_000, 0.0009, 12_500, 20,
      assessEvmToken({ is_honeypot: "0", is_open_source: "1", is_mintable: "1", buy_tax: "0.08", sell_tax: "0.12", holder_count: "140", is_proxy: "0" }, market(12_500, 20))),
  ];

  const make = (addr: WatchAddress, holdings: Holding[]) =>
    saveSnapshot({
      addressId: addr.id,
      fetchedAt: new Date().toISOString(),
      holdings,
      totalUsd: holdings.reduce((sum, h) => sum + (h.valueUsd ?? 0), 0),
      errors: [],
    });
  await make(whale, whaleHoldings);
  await make(trader, traderHoldings);
  await make(fresh, freshHoldings);

  // Value history for the dashboard chart: a gentle, repeatable random walk that ends at today's value.
  let seed = 42;
  const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const STEPS = 56; // 14 days, one point every 6 hours
  const history: HistoryPoint[] = [];
  for (const [addr, holdings] of [[whale, whaleHoldings], [trader, traderHoldings], [fresh, freshHoldings]] as const) {
    const end = holdings.reduce((sum, h) => sum + (h.valueUsd ?? 0), 0);
    for (let i = 0; i <= STEPS; i++) {
      const trend = 0.84 + 0.16 * (i / STEPS);
      const wiggle = i === STEPS ? 0 : (rand() - 0.5) * 0.05;
      history.push({ addressId: addr.id, ts: NOW() - (STEPS - i) * 6 * HOUR, totalUsd: end * (trend + wiggle) });
    }
  }
  await db.history.bulkAdd(history);

  const ev = (addr: WatchAddress, kind: EventKind, chain: ChainId, symbol: string, name: string, amount: number, usd: number, hoursAgo: number): ActivityEvent => ({
    id: newId(), addressId: addr.id, ts: NOW() - hoursAgo * HOUR, kind, chain, tokenAddress: null, symbol, name, amount, usd,
  });
  await db.events.bulkAdd([
    ev(whale, "bought", "ethereum", "PEPE", "Pepe", 4_200_000_000, 52_080, 2),
    ev(trader, "bought", "solana", "SOL", "Solana", 1200, 202_080, 5),
    ev(fresh, "opened", "bsc", "ELONRUG", "Elon Rug", 19_000_000, 17_100, 3),
    ev(whale, "sold", "ethereum", "ETH", "Ethereum", -120, 381_630, 9),
    ev(trader, "sold", "solana", "BONK", "Bonk", -300_000_000, 7_230, 13),
    ev(fresh, "bought", "bsc", "BNB", "BNB Chain", 5, 3_061, 20),
    ev(whale, "bought", "base", "BRETT", "Brett", 600_000, 70_800, 26),
    ev(whale, "risk", "ethereum", "SAFEMOON2", "SafeMoon 2.0", 880_000_000, 360_800, 30),
    ev(trader, "risk", "solana", "MOONDOG", "Moon Dog", 55_000_000, 115_500, 40),
    ev(trader, "closed", "solana", "WIF", "dogwifhat", -150_000, 94_500, 52),
    ev(whale, "opened", "ethereum", "PEPE", "Pepe", 91_000_000_000, 1_128_400, 70),
  ]);
}

declare global {
  interface Window {
    __loupeSeedDemo?: typeof seedDemo;
  }
}
window.__loupeSeedDemo = seedDemo;
