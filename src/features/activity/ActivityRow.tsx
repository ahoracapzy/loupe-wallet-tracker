import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowDownRight, ArrowUpRight, LogOut, ShieldAlert, Sparkles } from "lucide-react";
import { CHAINS } from "@/lib/chains";
import { cleanText } from "@/lib/text";
import { formatCurrency, formatTimeAgo, formatTokenAmount } from "@/lib/utils";
import { useSettings } from "@/hooks/useSettings";
import type { ActivityEvent, EventKind } from "@/types";

const STYLE: Record<EventKind, { icon: typeof ArrowUpRight; className: string }> = {
  bought: { icon: ArrowUpRight, className: "bg-gain/10 text-gain" },
  opened: { icon: Sparkles, className: "bg-gain/10 text-gain" },
  sold: { icon: ArrowDownRight, className: "bg-loss/10 text-loss" },
  closed: { icon: LogOut, className: "bg-loss/10 text-loss" },
  risk: { icon: ShieldAlert, className: "bg-[#f59e0b]/10 text-[#f59e0b]" },
};

/** One line of the activity feed: what a followed wallet did. */
export function ActivityRow({ event, wallet, compact = false }: { event: ActivityEvent; wallet: string; compact?: boolean }) {
  const { t } = useTranslation();
  const { language } = useSettings();
  const style = STYLE[event.kind];
  const Icon = style.icon;
  const amount = formatTokenAmount(Math.abs(event.amount), language);
  const sign = event.amount < 0 ? "−" : event.kind === "risk" ? "" : "+";

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.className}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-ink">
          <span className="font-medium">{t(`activity.kind.${event.kind}`)}</span>{" "}
          <span className="font-medium" dir="ltr">{event.symbol}</span>
        </p>
        <p className="truncate text-xs text-muted">
          <Link to={`/address/${event.addressId}`} className="hover:text-ink hover:underline">
            {cleanText(wallet, 40)}
          </Link>
          {" · "}
          {CHAINS[event.chain].name}
          {!compact && event.name && event.name !== event.symbol ? ` · ${event.name}` : ""}
        </p>
      </div>
      <div className="sensitive shrink-0 text-end">
        <p className="text-sm text-ink" dir="ltr">
          {event.usd === null ? "—" : `≈ ${formatCurrency(event.usd, "USD", language)}`}
        </p>
        <p className="text-xs text-muted" dir="ltr" title={new Date(event.ts).toLocaleString(language)}>
          {sign}
          {amount} {event.symbol} · {formatTimeAgo(new Date(event.ts).toISOString(), language)}
        </p>
      </div>
    </li>
  );
}
