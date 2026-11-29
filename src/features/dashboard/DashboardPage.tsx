import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { db } from "@/lib/db";
import * as engine from "@/lib/engine";
import { buildTotalSeries } from "@/lib/series";
import { CHAINS } from "@/lib/chains";
import { intlTag } from "@/lib/languages";
import { cleanText } from "@/lib/text";
import { formatAxisCurrency, formatCurrency, formatPercent, formatShortDate, formatTimeAgo } from "@/lib/utils";
import { useSettings } from "@/hooks/useSettings";
import { AddAddressDialog } from "@/features/watchlist/AddAddressDialog";
import { ActivityRow } from "@/features/activity/ActivityRow";
import type { Holding } from "@/types";

type Range = "24h" | "7d" | "30d" | "all";
const RANGE_MS: Record<Exclude<Range, "all">, number> = { "24h": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000 };

export function DashboardPage() {
  const { t } = useTranslation();
  const { language } = useSettings();
  const addresses = useLiveQuery(() => db.watchAddresses.toArray(), []);
  const snapshots = useLiveQuery(() => db.snapshots.toArray(), []);
  const history = useLiveQuery(() => db.history.toArray(), []);
  const recent = useLiveQuery(() => db.events.orderBy("ts").reverse().limit(5).toArray(), []);
  const [range, setRange] = useState<Range>("7d");
  const [adding, setAdding] = useState(false);
  const [shares, setShares] = useState<number[]>([]);

  const ids = useMemo(() => (addresses ?? []).map((a) => a.id), [addresses]);
  const labels = useMemo(() => new Map((addresses ?? []).map((a) => [a.id, a.label])), [addresses]);

  const series = useMemo(() => {
    const to = Date.now();
    const from = range === "all" ? 0 : to - RANGE_MS[range];
    return buildTotalSeries(history ?? [], ids, { from, to });
  }, [history, ids, range]);

  const total = (snapshots ?? []).filter((s) => ids.includes(s.addressId)).reduce((sum, s) => sum + s.totalUsd, 0);
  const risky = (snapshots ?? []).reduce(
    (sum, s) => sum + s.holdings.filter((h) => h.risk.level === "danger" || h.risk.level === "caution").length,
    0,
  );
  const lastUpdate = (snapshots ?? []).reduce<string | null>((latest, s) => (!latest || s.fetchedAt > latest ? s.fetchedAt : latest), null);

  const top = useMemo(() => {
    const merged = new Map<string, Holding>();
    for (const snap of snapshots ?? []) {
      for (const h of snap.holdings) {
        if ((h.valueUsd ?? 0) <= 0) continue;
        const key = `${h.chain}:${h.tokenAddress ?? "native"}`;
        const existing = merged.get(key);
        merged.set(key, existing ? { ...existing, amount: existing.amount + h.amount, valueUsd: (existing.valueUsd ?? 0) + (h.valueUsd ?? 0) } : h);
      }
    }
    return [...merged.values()].sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0)).slice(0, 6);
  }, [snapshots]);

  // Share of the total for each row: calculated by the C++ engine.
  useEffect(() => {
    let cancelled = false;
    engine.allocationPercentages(top.map((h) => h.valueUsd ?? 0)).then((result) => {
      if (!cancelled) setShares(result);
    });
    return () => {
      cancelled = true;
    };
  }, [top]);

  if (!addresses || !snapshots || !history || !recent) return null;

  if (addresses.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Eye}
          title={t("dashboard.emptyText")}
          action={
            <Button onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4" />
              {t("watchlist.add")}
            </Button>
          }
        />
        <AddAddressDialog open={adding} onClose={() => setAdding(false)} />
      </Card>
    );
  }

  const first = series[0];
  const last = series[series.length - 1];
  const change = first && last ? last.total - first.total : null;
  const changePct = first && last && first.total > 0 ? ((last.total - first.total) / first.total) * 100 : null;
  const rangeLabel = (r: Range) => t(`dashboard.range.${r}`);
  // Evenly spaced labels under the chart (times for short ranges, dates for long ones).
  const shortSpan = first && last ? last.ts - first.ts < 2 * 86_400_000 : false;
  const ticks = first && last ? Array.from({ length: 6 }, (_, i) => Math.round(first.ts + ((last.ts - first.ts) * i) / 5)) : undefined;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.totalValue")}</CardTitle>
          </CardHeader>
          <p className="sensitive font-display text-2xl font-semibold text-ink" dir="ltr">
            {formatCurrency(total, "USD", language)}
          </p>
          {lastUpdate && <p className="mt-1 text-[11px] text-muted">{t("watchlist.updated", { time: formatTimeAgo(lastUpdate, language) })}</p>}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.change", { range: rangeLabel(range) })}</CardTitle>
          </CardHeader>
          <p
            className={`sensitive font-display text-2xl font-semibold ${change === null ? "text-muted" : change >= 0 ? "text-gain" : "text-loss"}`}
            dir="ltr"
          >
            {change === null ? "—" : formatCurrency(change, "USD", language)}
          </p>
          {changePct !== null && (
            <p className={`mt-1 text-xs ${changePct >= 0 ? "text-gain" : "text-loss"}`} dir="ltr">
              {formatPercent(changePct, language)}
            </p>
          )}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.wallets")}</CardTitle>
          </CardHeader>
          <p className="font-display text-2xl font-semibold text-ink">{addresses.length}</p>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("address.riskyCount")}</CardTitle>
          </CardHeader>
          <p className={`font-display text-2xl font-semibold ${risky > 0 ? "text-loss" : "text-ink"}`}>{risky}</p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("dashboard.valueOverTime")}</CardTitle>
          <div className="flex gap-1">
            {(["24h", "7d", "30d", "all"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${range === r ? "bg-surface-raised text-ink" : "text-muted hover:text-ink"}`}
              >
                {rangeLabel(r)}
              </button>
            ))}
          </div>
        </CardHeader>
        {series.length < 2 ? (
          <p className="py-14 text-center text-sm text-muted">{t("dashboard.chartEmpty")}</p>
        ) : (
          <div className="sensitive h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="valueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="ts"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  ticks={ticks}
                  tickFormatter={(v: number) =>
                    shortSpan
                      ? new Intl.DateTimeFormat(intlTag(language), { hour: "numeric", minute: "2-digit" }).format(new Date(v))
                      : formatShortDate(new Date(v).toISOString(), language)
                  }
                  stroke="var(--color-muted)"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v: number) => formatAxisCurrency(v, "USD", language)}
                  stroke="var(--color-muted)"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Tooltip
                  contentStyle={{ background: "var(--color-surface-raised)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "var(--color-muted)" }}
                  labelFormatter={(v) => new Date(Number(v)).toLocaleString(language)}
                  formatter={(v) => [formatCurrency(Number(v), "USD", language), t("dashboard.totalValue")]}
                />
                <Area type="monotone" dataKey="total" stroke="#8b5cf6" strokeWidth={2} fill="url(#valueFill)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.topHoldings")}</CardTitle>
          </CardHeader>
          {top.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">{t("address.none")}</p>
          ) : (
            <ul className="space-y-3">
              {top.map((h, i) => (
                <li key={`${h.chain}:${h.tokenAddress ?? "native"}`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-ink">
                      <span className="font-medium" dir="ltr">{cleanText(h.symbol, 16)}</span>
                      <span className="ms-2 text-xs text-muted">{CHAINS[h.chain].name}</span>
                    </span>
                    <span className="sensitive shrink-0 text-ink" dir="ltr">
                      {formatCurrency(h.valueUsd ?? 0, "USD", language)}
                      <span className="ms-2 text-xs text-muted">{(shares[i] ?? 0).toFixed(1)}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                    <div className="brand-gradient h-full rounded-full" style={{ width: `${Math.min(100, Math.max(1, shares[i] ?? 0))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.recentActivity")}</CardTitle>
            <Link to="/activity" className="text-xs font-medium text-cyan hover:underline">
              {t("dashboard.viewAll")}
            </Link>
          </CardHeader>
          {recent.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Activity className="h-5 w-5 text-muted" />
              <p className="max-w-xs text-sm text-muted">{t("activity.empty")}</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((event) => (
                <ActivityRow key={event.id} event={event} wallet={labels.get(event.addressId) ?? "?"} compact />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
