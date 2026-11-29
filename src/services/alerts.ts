import { cleanText } from "@/lib/text";
import type { ActivityEvent, AppSettings, PortfolioSnapshot } from "@/types";
import { holdingKey } from "./changes";

export interface AlertConfig {
  enabled: boolean;
  bigMovePct: number;
  tradeMinUsd: number;
  risk: boolean;
}

export const DEFAULT_ALERTS: AlertConfig = { enabled: false, bigMovePct: 5, tradeMinUsd: 1000, risk: true };

const clean = (value: number | undefined, fallback: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.min(value, max) : fallback;

export function alertConfig(
  settings: Pick<AppSettings, "notificationsOn" | "alertBigMovePct" | "alertTradeMinUsd" | "alertRisk">,
): AlertConfig {
  return {
    enabled: settings.notificationsOn === true,
    bigMovePct: clean(settings.alertBigMovePct, DEFAULT_ALERTS.bigMovePct, 1000),
    tradeMinUsd: clean(settings.alertTradeMinUsd, DEFAULT_ALERTS.tradeMinUsd, 1e12),
    risk: settings.alertRisk !== false,
  };
}

/** One desktop notification, as a code + numbers; it is turned into a sentence in the user's language when shown. */
export interface Notice {
  code: "bought" | "opened" | "sold" | "closed" | "risk" | "bigUp" | "bigDown";
  params: { wallet: string; symbol?: string; usd?: number; pct?: number };
}

const MAX_NOTICES_PER_REFRESH = 4;

export function evaluateAlerts(input: {
  label: string;
  prev: PortfolioSnapshot | undefined;
  next: PortfolioSnapshot;
  events: ActivityEvent[];
  config: AlertConfig;
}): Notice[] {
  const { prev, next, events, config } = input;
  if (!config.enabled) return [];
  const wallet = cleanText(input.label, 40) || "?";
  const notices: Notice[] = [];

  const riskKeys = new Set(events.filter((e) => e.kind === "risk").map(holdingKey));
  if (config.risk) {
    for (const e of events) {
      if (e.kind === "risk") notices.push({ code: "risk", params: { wallet, symbol: e.symbol, usd: e.usd ?? undefined } });
    }
  }

  if (config.tradeMinUsd > 0) {
    for (const e of events) {
      if (e.kind === "risk" || e.usd === null || e.usd < config.tradeMinUsd) continue;
      if (riskKeys.has(holdingKey(e))) continue; // the risk warning already covers this token
      notices.push({ code: e.kind, params: { wallet, symbol: e.symbol, usd: e.usd } });
    }
  }

  // Compare totals only when both loads were complete, otherwise a failed network looks like a crash in value.
  if (config.bigMovePct > 0 && prev && prev.errors.length === 0 && next.errors.length === 0 && prev.totalUsd >= 100) {
    const pct = ((next.totalUsd - prev.totalUsd) / prev.totalUsd) * 100;
    if (Math.abs(pct) >= config.bigMovePct) {
      notices.push({ code: pct > 0 ? "bigUp" : "bigDown", params: { wallet, pct: Math.round(Math.abs(pct) * 10) / 10 } });
    }
  }
  return notices.slice(0, MAX_NOTICES_PER_REFRESH);
}
