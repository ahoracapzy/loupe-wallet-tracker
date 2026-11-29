import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { addWatchAddress, findWatchAddress } from "@/lib/db";
import {
  CHAINS,
  DEFAULT_EVM_CHAINS,
  EVM_CHAINS,
  detectAddressKind,
  normalizeAddress,
  shortAddress,
} from "@/lib/chains";
import { refreshAddress } from "@/services/refresh";
import type { ChainId } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AddAddressDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [chains, setChains] = useState<ChainId[]>(DEFAULT_EVM_CHAINS);
  const [error, setError] = useState<string | undefined>();

  const kind = detectAddressKind(address);

  function close() {
    setLabel("");
    setAddress("");
    setChains(DEFAULT_EVM_CHAINS);
    setError(undefined);
    onClose();
  }

  function toggleChain(chain: ChainId) {
    setChains((current) => (current.includes(chain) ? current.filter((c) => c !== chain) : [...current, chain]));
  }

  async function submit() {
    if (!kind) return setError(t("addAddress.invalid"));
    if (kind === "evm" && chains.length === 0) return setError(t("addAddress.needNetwork"));
    const normalized = normalizeAddress(address, kind);
    if (await findWatchAddress(normalized)) return setError(t("addAddress.duplicate"));
    const row = await addWatchAddress({
      address: normalized,
      kind,
      label: label.trim() || shortAddress(normalized),
      chains: kind === "solana" ? ["solana"] : EVM_CHAINS.filter((c) => chains.includes(c)),
    });
    close();
    void refreshAddress(row); // start loading in the background
  }

  return (
    <Dialog open={open} onClose={close} title={t("addAddress.title")}>
      <div className="space-y-4">
        <div>
          <Label htmlFor="address">{t("addAddress.address")}</Label>
          <Input
            id="address"
            name="address"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setError(undefined);
            }}
            placeholder={t("addAddress.addressPlaceholder")}
            dir="ltr"
            autoFocus
            spellCheck={false}
          />
          {address.trim() !== "" && (
            <p className={kind ? "mt-1 text-xs text-gain" : "mt-1 text-xs text-loss"}>
              {kind === "evm" ? t("addAddress.kindEvm") : kind === "solana" ? t("addAddress.kindSolana") : t("addAddress.invalid")}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="label">{t("addAddress.label")}</Label>
          <Input
            id="label"
            name="label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t("addAddress.labelPlaceholder")}
          />
        </div>

        {kind === "evm" && (
          <div>
            <Label>{t("addAddress.networks")}</Label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {EVM_CHAINS.map((chain) => (
                <label key={chain} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={chains.includes(chain)}
                    onChange={() => toggleChain(chain)}
                    className="h-4 w-4 accent-violet"
                  />
                  {CHAINS[chain].name}
                </label>
              ))}
            </div>
          </div>
        )}

        <FieldError>{error}</FieldError>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>
          {t("common.cancel")}
        </Button>
        <Button onClick={submit}>{t("addAddress.submit")}</Button>
      </div>
    </Dialog>
  );
}
