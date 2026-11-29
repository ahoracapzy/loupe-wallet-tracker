import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/hooks/useSettings";
import { AlertTriangle, Eye, FileDown, ListPlus, Loader2, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { addWatchAddress, db } from "@/lib/db";
import { EXAMPLE_WALLETS } from "@/lib/examples";
import { toCsv } from "@/lib/csv";
import { saveTextFile } from "@/lib/files";
import { CHAINS, DEFAULT_EVM_CHAINS, shortAddress } from "@/lib/chains";
import { formatCurrency, formatTimeAgo, todayIso } from "@/lib/utils";
import { cleanText } from "@/lib/text";
import { refreshAll, useLoadingIds } from "@/services/refresh";
import type { PortfolioSnapshot, WatchAddress } from "@/types";
import { AddAddressDialog } from "./AddAddressDialog";
import { ImportDialog } from "./ImportDialog";
import { CopyButton } from "./CopyButton";

export function WatchlistPage() {
  const { t } = useTranslation();
  const addresses = useLiveQuery(() => db.watchAddresses.orderBy("createdAt").toArray(), []);
  const snapshots = useLiveQuery(() => db.snapshots.toArray(), []);
  const loading = useLoadingIds();
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  if (!addresses || !snapshots) return null;
  const followed = new Set(addresses.map((a) => a.address));

  async function addExamples() {
    for (const example of EXAMPLE_WALLETS) {
      if (followed.has(example.address)) continue;
      await addWatchAddress({ address: example.address, kind: "evm", label: example.label, chains: [...DEFAULT_EVM_CHAINS] });
    }
    void refreshAll();
  }

  async function exportList() {
    const rows: string[][] = [["label", "address", "networks"]];
    for (const a of addresses ?? []) rows.push([a.label, a.address, a.chains.map((c) => CHAINS[c].name).join(" ")]);
    await saveTextFile(`loupe-watchlist-${todayIso()}.csv`, toCsv(rows), "text/csv");
  }
  const byId = new Map(snapshots.map((s) => [s.addressId, s]));
  const needsKey = (snapshots ?? []).some((snap) => snap.errors.some((e) => e.code === "noKey"));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {addresses.length > 0 && (
          <Button variant="ghost" onClick={() => void exportList()}>
            <FileDown className="h-4 w-4" />
            {t("watchlist.export")}
          </Button>
        )}
        <Button variant="ghost" onClick={() => setImporting(true)}>
          <ListPlus className="h-4 w-4" />
          {t("watchlist.import")}
        </Button>
        {addresses.length > 0 && (
          <Button variant="secondary" onClick={() => void refreshAll()} disabled={loading.size > 0}>
            {loading.size > 0 ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {t("watchlist.refreshAll")}
          </Button>
        )}
        <Button onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" />
          {t("watchlist.add")}
        </Button>
      </div>

      {needsKey && (
        <Card className="flex items-center gap-3 border-[#f59e0b]/40">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#f59e0b]" />
          <p className="flex-1 text-sm text-ink">{t("watchlist.noKeyBanner")}</p>
          <Link to="/settings" className="text-sm font-medium text-cyan hover:underline">
            {t("watchlist.goSettings")}
          </Link>
        </Card>
      )}

      {addresses.length === 0 ? (
        <Card>
          <EmptyState
            icon={Eye}
            title={t("watchlist.emptyText")}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button onClick={() => setAdding(true)}>
                  <Plus className="h-4 w-4" />
                  {t("watchlist.add")}
                </Button>
                <Button variant="secondary" onClick={() => void addExamples()}>
                  {t("watchlist.tryExamples")}
                </Button>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {addresses.map((address) => (
            <AddressCard key={address.id} address={address} snapshot={byId.get(address.id)} loading={loading.has(address.id)} />
          ))}
        </div>
      )}

      <AddAddressDialog open={adding} onClose={() => setAdding(false)} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} followed={followed} />
    </div>
  );
}

function AddressCard({ address, snapshot, loading }: { address: WatchAddress; snapshot?: PortfolioSnapshot; loading: boolean }) {
  const { t } = useTranslation();
  const { language } = useSettings();
  const navigate = useNavigate();
  const risky = snapshot?.holdings.filter((h) => h.risk.level === "danger" || h.risk.level === "caution").length ?? 0;
  const dangerous = snapshot?.holdings.some((h) => h.risk.level === "danger") ?? false;

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/address/${address.id}`)}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/address/${address.id}`)}
      className="cursor-pointer transition-colors hover:border-violet"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{cleanText(address.label, 60)}</p>
          <p className="flex items-center gap-1 text-xs text-muted" dir="ltr">
            {shortAddress(address.address)}
            <CopyButton text={address.address} />
          </p>
        </div>
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted" />}
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {address.chains.map((chain) => (
          <span key={chain} className="rounded-full bg-surface-raised px-2 py-0.5 text-[11px] text-muted">
            {CHAINS[chain].name}
          </span>
        ))}
      </div>

      <p className="sensitive mt-4 font-display text-2xl font-semibold text-ink" dir="ltr">
        {snapshot ? formatCurrency(snapshot.totalUsd, "USD", language) : "—"}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {snapshot ? t("watchlist.tokens", { count: snapshot.holdings.length }) : loading ? t("watchlist.loading") : t("watchlist.notLoaded")}
        </span>
        {risky > 0 && (
          <span className={dangerous ? "font-medium text-loss" : "font-medium text-[#f59e0b]"}>
            {t("watchlist.risky", { count: risky })}
          </span>
        )}
        {snapshot && snapshot.errors.length > 0 && (
          <span className="flex items-center gap-1 text-[#f59e0b]">
            <AlertTriangle className="h-3 w-3" />
            {t("watchlist.hasErrors")}
          </span>
        )}
      </div>
      {snapshot && <p className="mt-1 text-[11px] text-muted">{t("watchlist.updated", { time: formatTimeAgo(snapshot.fetchedAt, language) })}</p>}
    </Card>
  );
}
