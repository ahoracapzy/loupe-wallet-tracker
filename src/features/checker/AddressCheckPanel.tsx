import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, ShieldQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { EVM_CHAINS, CHAINS } from "@/lib/chains";
import { checkAddress, isFlagged, type AddressReport } from "@/services/addressCheck";
import { InvalidAddressError } from "@/services/checker";
import type { ChainId } from "@/types";

export function AddressCheckPanel() {
  const { t } = useTranslation();
  const [chain, setChain] = useState<ChainId>("ethereum");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [report, setReport] = useState<AddressReport | null>(null);

  async function run() {
    if (busy || !address.trim()) return;
    setBusy(true);
    setError(undefined);
    setReport(null);
    try {
      setReport(await checkAddress(chain, address));
    } catch (e) {
      setError(e instanceof InvalidAddressError ? t("addressCheck.invalid") : t("addressCheck.failed"));
    } finally {
      setBusy(false);
    }
  }

  const flagged = report ? isFlagged(report) : false;

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-4 text-sm text-muted">{t("addressCheck.intro")}</p>
        <div className="grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="addrcheck-network">{t("checker.network")}</Label>
            <Select id="addrcheck-network" value={chain} onChange={(e) => setChain(e.target.value as ChainId)}>
              {EVM_CHAINS.map((c) => (
                <option key={c} value={c}>
                  {CHAINS[c].name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="addrcheck-address">{t("addressCheck.address")}</Label>
            <Input
              id="addrcheck-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void run()}
              placeholder="0x…"
              dir="ltr"
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <Button onClick={() => void run()} disabled={busy || !address.trim()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("addressCheck.run")}
          </Button>
        </div>
        <FieldError>{error}</FieldError>
      </Card>

      {report && (
        <Card className={flagged ? "border-loss/50" : undefined}>
          <div className="flex items-start gap-3">
            {flagged ? <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-loss" /> : <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-gain" />}
            <div className="min-w-0 space-y-2">
              <p className={flagged ? "font-display text-lg font-semibold text-loss" : "font-display text-lg font-semibold text-ink"}>
                {flagged ? t("addressCheck.flagged") : t("addressCheck.clean")}
              </p>
              {flagged && (
                <ul className="space-y-1">
                  {report.flags.map((flag) => (
                    <li key={flag} className="text-sm text-loss">
                      • {t(`addressCheck.flag.${flag}`)}
                    </li>
                  ))}
                  {report.maliciousContracts > 0 && (
                    <li className="text-sm text-loss">• {t("addressCheck.maliciousContracts", { count: report.maliciousContracts })}</li>
                  )}
                </ul>
              )}
              {!flagged && <p className="text-sm text-muted">{t("addressCheck.cleanNote")}</p>}
              {report.isContract !== null && (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  {report.isContract ? <AlertTriangle className="h-3.5 w-3.5" /> : <ShieldQuestion className="h-3.5 w-3.5" />}
                  {report.isContract ? t("addressCheck.isContract") : t("addressCheck.isWallet")}
                </p>
              )}
              <p className="text-[11px] text-muted">{t("addressCheck.source")}</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
