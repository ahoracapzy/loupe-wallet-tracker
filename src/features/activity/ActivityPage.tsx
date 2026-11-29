import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { db } from "@/lib/db";
import { CHAINS } from "@/lib/chains";
import { toCsv } from "@/lib/csv";
import { saveTextFile } from "@/lib/files";
import { todayIso } from "@/lib/utils";
import type { EventKind } from "@/types";
import { ActivityRow } from "./ActivityRow";

type Filter = "all" | "buys" | "sells" | "risk";
const KINDS: Record<Filter, EventKind[] | null> = {
  all: null,
  buys: ["bought", "opened"],
  sells: ["sold", "closed"],
  risk: ["risk"],
};
const SHOWN = 200;

export function ActivityPage() {
  const { t } = useTranslation();
  const addresses = useLiveQuery(() => db.watchAddresses.toArray(), []);
  const events = useLiveQuery(() => db.events.orderBy("ts").reverse().limit(1000).toArray(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const [wallet, setWallet] = useState("all");

  const labels = useMemo(() => new Map((addresses ?? []).map((a) => [a.id, a.label])), [addresses]);
  const visible = useMemo(() => {
    const kinds = KINDS[filter];
    return (events ?? []).filter((e) => (!kinds || kinds.includes(e.kind)) && (wallet === "all" || e.addressId === wallet));
  }, [events, filter, wallet]);

  if (!addresses || !events) return null;

  async function exportCsv() {
    const rows: (string | number | null)[][] = [["Time", "Wallet", "Action", "Network", "Token", "Contract", "Amount change", "Estimated USD"]];
    for (const e of visible) {
      rows.push([
        new Date(e.ts).toISOString(),
        labels.get(e.addressId) ?? "",
        e.kind,
        CHAINS[e.chain].name,
        e.symbol,
        e.tokenAddress,
        e.amount,
        e.usd === null ? null : Math.round(e.usd * 100) / 100,
      ]);
    }
    await saveTextFile(`loupe-activity-${todayIso()}.csv`, toCsv(rows), "text/csv");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-surface p-1">
          {(Object.keys(KINDS) as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${filter === f ? "bg-surface-raised text-ink" : "text-muted hover:text-ink"}`}
            >
              {t(`activity.filter.${f}`)}
            </button>
          ))}
        </div>
        {addresses.length > 1 && (
          <Select value={wallet} onChange={(e) => setWallet(e.target.value)} className="h-9 w-auto min-w-40" aria-label={t("activity.wallet")}>
            <option value="all">{t("activity.allWallets")}</option>
            {addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
        )}
        <div className="flex-1" />
        <Button variant="secondary" size="sm" onClick={() => void exportCsv()} disabled={visible.length === 0}>
          <Download className="h-4 w-4" />
          {t("common.exportCsv")}
        </Button>
      </div>

      <Card>
        {addresses.length === 0 ? (
          <EmptyState
            icon={Eye}
            title={t("activity.noWallets")}
            action={
              <Link to="/watchlist" className="text-sm font-medium text-cyan hover:underline">
                {t("nav.watchlist")}
              </Link>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={Eye} title={events.length === 0 ? t("activity.empty") : t("activity.noMatch")} />
        ) : (
          <ul className="divide-y divide-border">
            {visible.slice(0, SHOWN).map((event) => (
              <ActivityRow key={event.id} event={event} wallet={labels.get(event.addressId) ?? "?"} />
            ))}
          </ul>
        )}
      </Card>
      <p className="text-xs text-muted">{t("activity.note")}</p>
    </div>
  );
}
