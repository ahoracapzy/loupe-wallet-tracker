import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useSettings } from "@/hooks/useSettings";
import { updateSettings } from "@/lib/db";
import { testBlockscoutKey } from "@/services/blockscout";
import { DEFAULT_SOLANA_RPC, isAllowedRpcUrl, testSolanaRpc } from "@/services/solana";

type TestResult = { name: string; ok: boolean; reason?: string }[];

export function DataSourcesCard() {
  const { t } = useTranslation();
  const settings = useSettings();
  const [key, setKey] = useState("");
  const [rpc, setRpc] = useState("");
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [rpcError, setRpcError] = useState(false);

  // Fill the boxes once the saved settings arrive.
  useEffect(() => {
    setKey(settings.blockscoutKey ?? "");
    setRpc(settings.solanaRpcUrl ?? "");
  }, [settings.blockscoutKey, settings.solanaRpcUrl]);

  async function save() {
    const rpcOk = rpc.trim() === "" || isAllowedRpcUrl(rpc.trim());
    setRpcError(!rpcOk);
    await updateSettings({ blockscoutKey: key.trim() || undefined, ...(rpcOk ? { solanaRpcUrl: rpc.trim() || undefined } : {}) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function test() {
    setTesting(true);
    setResults(null);
    await save();
    const out: TestResult = [];
    try {
      out.push({ name: await testBlockscoutKey(key.trim() || undefined), ok: true });
    } catch (error) {
      out.push({ name: "Blockscout", ok: false, reason: error instanceof Error ? error.message : String(error) });
    }
    try {
      await testSolanaRpc(rpc.trim() && isAllowedRpcUrl(rpc.trim()) ? rpc.trim() : undefined);
      out.push({ name: "Solana", ok: true });
    } catch (error) {
      out.push({ name: "Solana", ok: false, reason: error instanceof Error ? error.message : String(error) });
    }
    setResults(out);
    setTesting(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dataSources.title")}</CardTitle>
      </CardHeader>
      <p className="mb-4 text-xs text-muted">{t("dataSources.help")}</p>

      <div className="space-y-4">
        <div>
          <Label htmlFor="blockscoutKey">{t("dataSources.blockscoutKey")}</Label>
          <Input
            id="blockscoutKey"
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="proapi_..."
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
          />
          <p className="mt-1 text-xs text-muted">{t("dataSources.blockscoutHelp")}</p>
          <a
            href="https://dev.blockscout.com/"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-cyan hover:underline"
          >
            {t("dataSources.getKey")}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div>
          <Label htmlFor="solanaRpc">{t("dataSources.solanaRpc")}</Label>
          <Input id="solanaRpc" value={rpc} onChange={(e) => setRpc(e.target.value)} placeholder={DEFAULT_SOLANA_RPC} spellCheck={false} dir="ltr" />
          <p className="mt-1 text-xs text-muted">{t("dataSources.solanaRpcHelp")}</p>
          {rpcError && <p className="mt-1 text-xs text-loss">{t("dataSources.rpcNotSupported")}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={save}>{saved ? t("dataSources.saved") : t("common.save")}</Button>
          <Button variant="secondary" onClick={test} disabled={testing}>
            {testing && <Loader2 className="h-4 w-4 animate-spin" />}
            {testing ? t("dataSources.testing") : t("dataSources.test")}
          </Button>
        </div>

        {results && (
          <ul className="space-y-1 text-xs">
            {results.map((r) => (
              <li key={r.name} className={r.ok ? "text-gain" : "text-loss"}>
                {r.ok ? t("dataSources.testOk", { name: r.name }) : t("dataSources.testFailed", { name: r.name, reason: r.reason ?? "" })}
              </li>
            ))}
          </ul>
        )}

        <p className="text-xs text-muted">{t("dataSources.privacy")}</p>
      </div>
    </Card>
  );
}
