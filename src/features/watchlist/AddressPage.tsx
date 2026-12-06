import { Fragment, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowLeft, Download, ExternalLink, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { db, deleteWatchAddress, renameWatchAddress } from "@/lib/db";
import * as engine from "@/lib/engine";
import { CHAINS, explorerAddressUrl, explorerTokenUrl } from "@/lib/chains";
import { formatAxisCurrency, formatCurrency, formatPrice, formatTimeAgo, formatTokenAmount, todayIso } from "@/lib/utils";
import { cleanText } from "@/lib/text";
import { toCsv } from "@/lib/csv";
import { saveTextFile } from "@/lib/files";
import { useSettings } from "@/hooks/useSettings";
import { refreshAddress, useLoadingIds } from "@/services/refresh";
import { Coins } from "lucide-react";
import { ApprovalsCard } from "./ApprovalsCard";
import { CopyButton } from "./CopyButton";
import { RiskBadge, useReasonText } from "./RiskBadge";

const DUST_USD = 1;

export function AddressPage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const { language } = useSettings();
  const navigate = useNavigate();
  const reasonText = useReasonText();
  const address = useLiveQuery(() => db.watchAddresses.get(id), [id]);
  const snapshot = useLiveQuery(() => db.snapshots.get(id), [id]);
  const loading = useLoadingIds().has(id);

  const [hideDust, setHideDust] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [shares, setShares] = useState<number[]>([]);

  const holdings = snapshot?.holdings ?? [];
  const visible = hideDust ? holdings.filter((h) => (h.valueUsd ?? 0) >= DUST_USD) : holdings;
  const hiddenCount = holdings.length - visible.length;

  // Share of the wallet's value for each row: calculated by the C++ engine.
  useEffect(() => {
    let cancelled = false;
    engine.allocationPercentages(visible.map((h) => h.valueUsd ?? 0)).then((result) => {
      if (!cancelled) setShares(result);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot?.fetchedAt, hideDust]);

  if (address === undefined || snapshot === undefined) return null;
  if (!address) {
    return (
      <Card>
        <EmptyState icon={Coins} title={t("address.notFound")} action={<Link to="/watchlist" className="text-sm text-cyan hover:underline">{t("address.back")}</Link>} />
      </Card>
    );
  }

  const risky = holdings.filter((h) => h.risk.level === "danger" || h.risk.level === "caution").length;

  async function exportCsv() {
    if (!address) return;
    const rows: (string | number | null)[][] = [["Network", "Token", "Name", "Contract", "Amount", "Price USD", "Value USD", "Liquidity USD", "Safety"]];
    for (const h of holdings) {
      rows.push([CHAINS[h.chain].name, cleanText(h.symbol, 16), cleanText(h.name, 40), h.tokenAddress, h.amount, h.priceUsd, h.valueUsd, h.liquidityUsd, h.tokenAddress ? h.risk.level : null]);
    }
    await saveTextFile(`loupe-${cleanText(address.label, 30).replace(/[^\p{L}\p{N}]+/gu, "-") || "wallet"}-${todayIso()}.csv`, toCsv(rows), "text/csv");
  }
  const rowKey = (h: (typeof holdings)[number]) => `${h.chain}:${h.tokenAddress ?? "native"}`;

  return (
    <div className="space-y-4">
      <Link to="/watchlist" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("address.back")}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl font-semibold text-ink">{cleanText(address.label, 60)}</h2>
          <p className="flex items-center gap-1 text-sm text-muted" dir="ltr">
            <span className="truncate">{address.address}</span>
            <CopyButton text={address.address} />
            <a
              href={explorerAddressUrl(address.chains[0], address.address)}
              target="_blank"
              rel="noreferrer"
              title={t("address.openExplorer")}
              className="rounded p-1 hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void refreshAddress(address)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {t("common.refresh")}
          </Button>
          <Button variant="secondary" onClick={() => void exportCsv()} disabled={holdings.length === 0}>
            <Download className="h-4 w-4" />
            {t("common.exportCsv")}
          </Button>
          <Button
            variant="ghost"
            aria-label={t("address.rename")}
            title={t("address.rename")}
            onClick={() => {
              setNewLabel(address.label);
              setRenaming(true);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" aria-label={t("common.delete")} title={t("common.delete")} onClick={() => setDeleting(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {snapshot && snapshot.errors.length > 0 && (
        <Card className="space-y-1 border-[#f59e0b]/40">
          {snapshot.errors.map((e) => (
            <p key={e.chain} className="flex items-center gap-2 text-sm text-ink">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#f59e0b]" />
              <span>
                <strong>{CHAINS[e.chain].name}:</strong> {t(`errors.${e.code}`)}
                {e.code === "network" && e.message && (
                  <span className="ms-1 text-xs text-muted" dir="ltr">
                    ({cleanText(e.message, 100)})
                  </span>
                )}
              </span>
            </p>
          ))}
          {snapshot.errors.some((e) => e.code === "noKey" || e.code === "badKey") && (
            <Link to="/settings" className="text-sm font-medium text-cyan hover:underline">
              {t("watchlist.goSettings")}
            </Link>
          )}
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t("address.total")}</CardTitle>
          </CardHeader>
          <p className="sensitive font-display text-2xl font-semibold text-ink" dir="ltr">
            {snapshot ? formatCurrency(snapshot.totalUsd, "USD", language) : "—"}
          </p>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("address.tokenCount")}</CardTitle>
          </CardHeader>
          <p className="font-display text-2xl font-semibold text-ink">{holdings.length}</p>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("address.riskyCount")}</CardTitle>
          </CardHeader>
          <p className={risky > 0 ? "font-display text-2xl font-semibold text-loss" : "font-display text-2xl font-semibold text-ink"}>{risky}</p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("address.holdings")}</CardTitle>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={hideDust} onChange={(e) => setHideDust(e.target.checked)} className="h-4 w-4 accent-violet" />
            {t("address.hideDust")}
          </label>
        </CardHeader>

        {!snapshot ? (
          <EmptyState icon={Loader2} title={loading ? t("watchlist.loading") : t("watchlist.notLoaded")} />
        ) : visible.length === 0 ? (
          <EmptyState icon={Coins} title={t("address.none")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-2 py-2 text-start font-normal">{t("address.token")}</th>
                  <th className="px-2 py-2 text-end font-normal">{t("address.amount")}</th>
                  <th className="px-2 py-2 text-end font-normal">{t("address.price")}</th>
                  <th className="px-2 py-2 text-end font-normal">{t("address.value")}</th>
                  <th className="hidden px-2 py-2 text-end font-normal 2xl:table-cell">{t("address.share")}</th>
                  <th className="hidden px-2 py-2 text-end font-normal xl:table-cell">{t("address.liquidity")}</th>
                  <th className="px-2 py-2 text-start font-normal">{t("address.safety")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((h, i) => {
                  const key = rowKey(h);
                  const open = expanded === key;
                  return (
                    <Fragment key={key}>
                      <tr className="border-t border-border">
                        <td className="px-2 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-ink">
                                {h.tokenAddress ? (
                                  <a href={explorerTokenUrl(h.chain, h.tokenAddress)} target="_blank" rel="noreferrer" className="hover:underline" dir="ltr">
                                    {cleanText(h.symbol, 16)}
                                  </a>
                                ) : (
                                  <span dir="ltr">{cleanText(h.symbol, 16)}</span>
                                )}
                              </p>
                              <p className="max-w-[180px] truncate text-xs text-muted">
                                {CHAINS[h.chain].name}
                                {h.tokenAddress && h.name && h.name !== h.symbol ? ` · ${cleanText(h.name, 40)}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="sensitive px-2 py-2.5 text-end text-ink" dir="ltr">{formatTokenAmount(h.amount, language)}</td>
                        <td className="sensitive px-2 py-2.5 text-end text-muted" dir="ltr">{h.priceUsd === null ? "—" : formatPrice(h.priceUsd, language)}</td>
                        <td className="sensitive px-2 py-2.5 text-end font-medium text-ink" dir="ltr">{h.valueUsd === null ? "—" : formatCurrency(h.valueUsd, "USD", language)}</td>
                        <td className="sensitive hidden px-2 py-2.5 text-end text-muted 2xl:table-cell" dir="ltr">{h.valueUsd === null ? "—" : `${(shares[i] ?? 0).toFixed(1)}%`}</td>
                        <td className="hidden px-2 py-2.5 text-end text-muted xl:table-cell" dir="ltr">
                          {h.tokenAddress === null ? "—" : h.liquidityUsd === null ? "—" : formatAxisCurrency(h.liquidityUsd, "USD", language)}
                        </td>
                        <td className="px-2 py-2.5">
                          {h.tokenAddress === null ? (
                            <span className="text-muted">—</span>
                          ) : (
                            <button type="button" onClick={() => setExpanded(open ? null : key)} aria-expanded={open}>
                              <RiskBadge risk={h.risk} />
                            </button>
                          )}
                        </td>
                      </tr>
                      {open && (
                        <tr className="bg-surface-raised/40">
                          <td colSpan={7} className="px-4 py-3">
                            {h.risk.reasons.length === 0 ? (
                              <p className="text-xs text-muted">{h.risk.level === "safe" ? t("risk.nothingFound") : t("risk.reason.noSafetyData")}</p>
                            ) : (
                              <ul className="space-y-1">
                                {h.risk.reasons.map((reason, n) => (
                                  <li key={n} className={reason.level === "danger" ? "text-xs text-loss" : "text-xs text-[#f59e0b]"}>
                                    • {reasonText(reason)}
                                  </li>
                                ))}
                              </ul>
                            )}
                            <p className="mt-2 text-[11px] text-muted">{t("risk.disclaimer")}</p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {hiddenCount > 0 && (
          <button type="button" onClick={() => setHideDust(false)} className="mt-3 text-xs text-cyan hover:underline">
            {t("address.hiddenCount", { count: hiddenCount })} · {t("address.showAll")}
          </button>
        )}
      </Card>

      <ApprovalsCard address={address} />

      {snapshot && <p className="text-xs text-muted">{t("watchlist.updated", { time: formatTimeAgo(snapshot.fetchedAt, language) })}</p>}

      <Dialog open={renaming} onClose={() => setRenaming(false)} title={t("address.rename")}>
        <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} autoFocus />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRenaming(false)}>{t("common.cancel")}</Button>
          <Button
            onClick={async () => {
              if (newLabel.trim()) await renameWatchAddress(address.id, newLabel.trim());
              setRenaming(false);
            }}
          >
            {t("common.save")}
          </Button>
        </div>
      </Dialog>

      <ConfirmDialog
        open={deleting}
        title={t("address.deleteTitle")}
        description={t("address.deleteText")}
        onCancel={() => setDeleting(false)}
        onConfirm={async () => {
          await deleteWatchAddress(address.id);
          navigate("/watchlist");
        }}
      />
    </div>
  );
}
