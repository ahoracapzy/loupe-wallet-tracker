import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ExternalLink, Loader2, SearchCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { CHAINS, EVM_CHAINS, explorerTokenUrl } from "@/lib/chains";
import { formatAxisCurrency, formatPrice, formatUnit } from "@/lib/utils";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";
import { AddressCheckPanel } from "./AddressCheckPanel";
import { RiskBadge, useReasonText } from "@/features/watchlist/RiskBadge";
import { checkToken, InvalidAddressError, type TokenReport } from "@/services/checker";
import type { ChainId } from "@/types";

const NETWORKS: ChainId[] = [...EVM_CHAINS, "solana"];

function TokenChecker() {
  const { t } = useTranslation();
  const { language } = useSettings();
  const reasonText = useReasonText();
  const [chain, setChain] = useState<ChainId>("ethereum");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [report, setReport] = useState<TokenReport | null>(null);

  async function run() {
    if (busy || !address.trim()) return;
    setBusy(true);
    setError(undefined);
    setReport(null);
    try {
      setReport(await checkToken(chain, address));
    } catch (e) {
      setError(e instanceof InvalidAddressError ? t("checker.invalid") : t("checker.failed"));
    } finally {
      setBusy(false);
    }
  }

  const fact = (label: string, value: string | null) => (
    <div className="rounded-lg bg-surface-raised px-3 py-2">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-ink" dir="ltr">{value ?? "—"}</p>
    </div>
  );
  const age = (hours: number | null) =>
    hours === null ? null : hours < 48 ? formatUnit(hours, "hour", language) : formatUnit(Math.floor(hours / 24), "day", language);
  const pct = (v: number | null) => (v === null ? null : `${v}%`);

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-4 text-sm text-muted">{t("checker.intro")}</p>
        <div className="grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="checker-network">{t("checker.network")}</Label>
            <Select id="checker-network" value={chain} onChange={(e) => setChain(e.target.value as ChainId)}>
              {NETWORKS.map((c) => (
                <option key={c} value={c}>
                  {CHAINS[c].name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="checker-address">{t("checker.address")}</Label>
            <Input
              id="checker-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void run()}
              placeholder={chain === "solana" ? "So1ana…mint" : "0x…"}
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
            />
          </div>
          <Button onClick={() => void run()} disabled={busy || !address.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <SearchCheck className="h-4 w-4" />}
            {busy ? t("checker.checking") : t("checker.check")}
          </Button>
        </div>
        <FieldError>{error}</FieldError>
      </Card>

      {report && !report.found && (
        <Card>
          <EmptyState icon={AlertTriangle} title={t("checker.notFound")} />
        </Card>
      )}

      {report?.found && (
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-semibold text-ink" dir="ltr">
                {report.symbol}
                {report.name && report.name !== report.symbol && <span className="ms-2 text-sm font-normal text-muted">{report.name}</span>}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted" dir="ltr">
                {CHAINS[report.chain].name} · {report.address}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <RiskBadge risk={report.risk} />
              <a
                href={explorerTokenUrl(report.chain, report.address)}
                target="_blank"
                rel="noreferrer"
                title={t("address.openExplorer")}
                className="rounded p-1 text-muted hover:text-ink"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </CardHeader>

          <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {fact(t("address.price"), report.priceUsd === null ? null : formatPrice(report.priceUsd, language))}
            {fact(t("address.liquidity"), report.liquidityUsd === null ? null : formatAxisCurrency(report.liquidityUsd, "USD", language))}
            {fact(t("checker.poolAge"), age(report.poolAgeHours))}
            {report.chain === "solana"
              ? fact(t("checker.lpLocked"), pct(report.facts.lpLockedPct))
              : fact(t("checker.holders"), report.facts.holders === null ? null : new Intl.NumberFormat(language).format(report.facts.holders))}
            {report.chain !== "solana" && fact(t("checker.buyTax"), pct(report.facts.buyTaxPct))}
            {report.chain !== "solana" && fact(t("checker.sellTax"), pct(report.facts.sellTaxPct))}
            {report.chain !== "solana" &&
              fact(t("checker.openSource"), report.facts.openSource === null ? null : report.facts.openSource ? t("common.yes") : t("common.no"))}
          </div>

          <div>
            <CardTitle className="mb-2">{t("checker.findings")}</CardTitle>
            {report.risk.reasons.length === 0 ? (
              <p className="text-sm text-muted">{report.risk.level === "safe" ? t("risk.nothingFound") : t("risk.reason.noSafetyData")}</p>
            ) : (
              <ul className="space-y-1">
                {report.risk.reasons.map((reason, i) => (
                  <li key={i} className={reason.level === "danger" ? "text-sm text-loss" : "text-sm text-[#f59e0b]"}>
                    • {reasonText(reason)}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-[11px] text-muted">{t("risk.disclaimer")}</p>
        </Card>
      )}
    </div>
  );
}

export function CheckerPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"token" | "address">("token");
  const tabs = [
    { id: "token", label: t("checker.tabToken") },
    { id: "address", label: t("checker.tabAddress") },
  ] as const;
  return (
    <div className="space-y-4">
      <div role="tablist" className="inline-flex rounded-lg bg-surface-raised p-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn("rounded-md px-4 py-1.5 text-sm font-medium transition-colors", tab === item.id ? "bg-surface text-ink" : "text-muted hover:text-ink")}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "token" ? <TokenChecker /> : <AddressCheckPanel />}
    </div>
  );
}
