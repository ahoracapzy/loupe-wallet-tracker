import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Upload } from "lucide-react";
import { exportAllData, importAllData, isBackupApp } from "@/lib/db";
import { todayIso } from "@/lib/utils";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { saveTextFile } from "@/lib/files";

/** Save everything to one file, or restore from such a file. */
/** Quick check so a wrong file is rejected before we ask "replace everything?". */
function looksLikeBackup(text: string): boolean {
  try {
    const parsed = JSON.parse(text) as { app?: unknown; data?: unknown };
    return isBackupApp(parsed.app) && typeof parsed.data === "object" && parsed.data !== null;
  } catch {
    return false;
  }
}

export function BackupCard() {
  const { t } = useTranslation();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function onExport() {
    const json = await exportAllData();
    try {
      const saved = await saveTextFile(`loupe-backup-${todayIso()}.json`, json, "application/json");
      if (saved) setMessage({ kind: "ok", text: t("backup.exported") });
    } catch {
      setMessage({ kind: "error", text: t("backup.saveFailed") });
    }
  }

  async function onFileChosen(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    const text = await file.text();
    if (fileInput.current) fileInput.current.value = "";
    if (!looksLikeBackup(text)) {
      setMessage({ kind: "error", text: t("backup.failed") });
      return;
    }
    setPendingText(text);
  }

  async function onConfirmRestore() {
    if (pendingText === null) return;
    const result = await importAllData(pendingText);
    setPendingText(null);
    if (result.ok) {
      setMessage({ kind: "ok", text: t("backup.restored") });
    } else {
      setMessage({ kind: "error", text: t("backup.failed") });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("backup.title")}</CardTitle>
      </CardHeader>
      <p className="mb-4 text-xs text-muted">{t("backup.help")}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onExport}>
          <Download className="h-4 w-4" />
          {t("backup.export")}
        </Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          <Upload className="h-4 w-4" />
          {t("backup.restore")}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onFileChosen(e.target.files?.[0])}
        />
      </div>
      {message && (
        <p className={message.kind === "ok" ? "mt-3 text-sm text-gain" : "mt-3 text-sm text-loss"}>
          {message.text}
        </p>
      )}

      <Dialog open={pendingText !== null} onClose={() => setPendingText(null)} title={t("backup.confirmTitle")}>
        <p className="text-sm text-muted">{t("backup.confirmDescription")}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPendingText(null)}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" onClick={onConfirmRestore}>
            {t("backup.confirmRestore")}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
