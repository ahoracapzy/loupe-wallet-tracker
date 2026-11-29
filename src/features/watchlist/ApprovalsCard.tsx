import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/input";
import { CHAINS, explorerAddressUrl, shortAddress } from "@/lib/chains";
import { cleanText } from "@/lib/text";
import { useSettings } from "@/hooks/useSettings";
import { fetchApprovals, revokeUrl, type Approval } from "@/services/approvals";
import type { ChainId, WatchAddress } from "@/types";

function ApprovalRow({ approval, language }: { approval: Approval; language: string }) {
  const { t } = useTranslation();
  const danger = approval.level === "danger";
  return (
    <li className="rounded-lg bg-surface-raised px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink" dir="ltr">
          {approval.tokenSymbol}
          <span className="ms-2 rounded-full bg-surface px-2 py-0.5 text-[11px] font-normal text-muted">
            {approval.unlimited ? t("approvals.unlimited") : t("approvals.limited")}
          </span>
        </p>
        {approval.approvedAt && (
          <span className="text-[11px] text-muted">{t("approvals.approvedOn", { date: new Date(approval.approvedAt).toLocaleDateString(language) })}</span>
        )}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted">
        {t("approvals.spender")}:{" "}
        <a href={explorerAddressUrl(approval.chain, approval.spender)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline" dir="ltr">
          {approval.spenderName ?? t("approvals.unknownSpender")} · {shortAddress(approval.spender)}
          <ExternalLink className="h-3 w-3" />
        </a>
      </p>
      {approval.reasons.length > 0 && (
        <ul className="mt-1.5 space-y-0.5">
          {approval.reasons.map((code) => (
            <li key={code} className={danger ? "text-xs text-loss" : "text-xs text-[#f59e0b]"}>
              • {t(`approvals.reason.${code}`)}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function ApprovalsCard({ address }: { address: WatchAddress }) {
  const { t } = useTranslation();
  const { language } = useSettings();
  const networks = address.chains.filter((c) => CHAINS[c].evmId);
  const [chain, setChain] = useState<ChainId>(networks[0] ?? "ethereum");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<{ chain: ChainId; items: Approval[] } | null>(null);
  const [showNormal, setShowNormal] = useState(false);

  if (address.kind !== "evm" || networks.length === 0) return null;

  async function run() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    setResult(null);
    setShowNormal(false);
    try {
      setResult({ chain, items: await fetchApprovals(chain, address.address) });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const attention = result?.items.filter((a) => a.level !== "ok") ?? [];
  const normal = result?.items.filter((a) => a.level === "ok") ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("approvals.title")}</CardTitle>
      </CardHeader>
      <p className="mb-4 text-sm text-muted">{t("approvals.intro")}</p>
      <div className="grid gap-3 sm:grid-cols-[200px_auto] sm:items-end">
        <div>
          <Label htmlFor="approvals-network">{t("approvals.network")}</Label>
          <Select id="approvals-network" value={chain} onChange={(e) => setChain(e.target.value as ChainId)}>
            {networks.map((c) => (
              <option key={c} value={c}>
                {CHAINS[c].name}
              </option>
            ))}
          </Select>
        </div>
        <Button onClick={() => void run()} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {busy ? t("approvals.checking") : t("approvals.check")}
        </Button>
      </div>

      {failed && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[#f59e0b]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {t("approvals.failed")}
        </p>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          {result.items.length === 0 && <p className="text-sm text-gain">{t("approvals.none", { network: CHAINS[result.chain].name })}</p>}
          {attention.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-ink">{t("approvals.attention", { count: attention.length })}</p>
              <ul className="space-y-2">
                {attention.map((a) => (
                  <ApprovalRow key={`${a.tokenAddress}:${a.spender}`} approval={a} language={language} />
                ))}
              </ul>
            </div>
          )}
          {normal.length > 0 && (
            <div>
              <button type="button" onClick={() => setShowNormal((v) => !v)} className="text-xs text-cyan hover:underline" aria-expanded={showNormal}>
                {t("approvals.normal", { count: normal.length })}
              </button>
              {showNormal && (
                <ul className="mt-2 space-y-2">
                  {normal.map((a) => (
                    <ApprovalRow key={`${a.tokenAddress}:${a.spender}`} approval={a} language={language} />
                  ))}
                </ul>
              )}
            </div>
          )}
          <p className="text-[11px] text-muted">{t("approvals.disclaimer")}</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <p className="min-w-0 flex-1 text-xs text-muted">{t("approvals.revokeHelp")}</p>
        <a href={revokeUrl(chain, address.address)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-cyan hover:underline">
          {t("approvals.openRevoke")}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
      <p className="mt-2 text-[11px] text-muted">{cleanText(t("approvals.source"), 80)}</p>
    </Card>
  );
}
