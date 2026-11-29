import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileUp } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { addWatchAddress } from "@/lib/db";
import { DEFAULT_EVM_CHAINS } from "@/lib/chains";
import { parseImportList } from "@/lib/importList";
import { refreshAll } from "@/services/refresh";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Addresses already followed (lowercase for Ethereum-style, exact for Solana). */
  followed: ReadonlySet<string>;
}

/** Paste a list (or choose a .csv / .txt file) and follow many addresses at once. */
export function ImportDialog({ open, onClose, followed }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => parseImportList(text, followed), [text, followed]);

  function close() {
    setText("");
    onClose();
  }

  async function submit() {
    if (busy || parsed.entries.length === 0) return;
    setBusy(true);
    try {
      for (const entry of parsed.entries) {
        await addWatchAddress({
          address: entry.address,
          kind: entry.kind,
          label: entry.label,
          chains: entry.kind === "solana" ? ["solana"] : [...DEFAULT_EVM_CHAINS],
        });
      }
      close();
      void refreshAll(); // one gentle pass, not a request storm
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file || file.size > 1_000_000) return;
    setText(await file.text());
  }

  return (
    <Dialog open={open} onClose={close} title={t("importList.title")}>
      <p className="mb-3 text-sm text-muted">{t("importList.help")}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        dir="ltr"
        spellCheck={false}
        placeholder={"Whale 1, 0x…\n0x…"}
        className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-cyan focus:outline-none"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        <Button variant="ghost" onClick={() => fileRef.current?.click()}>
          <FileUp className="h-4 w-4" />
          {t("importList.pickFile")}
        </Button>
        {text.trim() !== "" && (
          <p className="text-xs text-muted">
            {t("importList.found", { count: parsed.entries.length })}
            {parsed.skipped > 0 ? ` · ${t("importList.skipped", { count: parsed.skipped })}` : ""}
          </p>
        )}
      </div>
      <p className="mt-2 text-[11px] text-muted">{t("importList.networks")}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>
          {t("common.cancel")}
        </Button>
        <Button onClick={() => void submit()} disabled={busy || parsed.entries.length === 0}>
          {t("importList.run", { count: parsed.entries.length })}
        </Button>
      </div>
    </Dialog>
  );
}
