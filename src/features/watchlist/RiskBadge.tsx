import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { cn, formatCurrency } from "@/lib/utils";
import type { RiskAssessment, RiskLevel, RiskReason } from "@/types";

const STYLE: Record<RiskLevel, { className: string; icon: typeof CheckCircle2 }> = {
  safe: { className: "border-gain/30 bg-gain/10 text-gain", icon: CheckCircle2 },
  caution: { className: "border-[#f59e0b]/30 bg-[#f59e0b]/10 text-[#f59e0b]", icon: AlertTriangle },
  danger: { className: "border-loss/30 bg-loss/10 text-loss", icon: ShieldAlert },
  unknown: { className: "border-border bg-surface-raised text-muted", icon: HelpCircle },
};

/** A translated sentence for one finding, e.g. "High trading tax: buy 5%, sell 99%." */
export function useReasonText() {
  const { t } = useTranslation();
  const { language } = useSettings();
  return (reason: RiskReason) => {
    const params = { ...(reason.params ?? {}) };
    // Money amounts are written the way the active language writes them ($5,000 / 5.000 $ ...).
    if (typeof params.usd === "number") params.usd = formatCurrency(params.usd, "USD", language);
    return t(`risk.reason.${reason.code}`, params);
  };
}

export function RiskBadge({ risk }: { risk: RiskAssessment }) {
  const { t } = useTranslation();
  const style = STYLE[risk.level];
  const Icon = style.icon;
  return (
    <span
      className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium", style.className)}
    >
      <Icon className="h-3 w-3" />
      {t(`risk.${risk.level}`)}
    </span>
  );
}
