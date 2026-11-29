import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { intlTag, textDirection } from "@/lib/languages";

// Currencies whose short symbol is unambiguous ("$" for USD, "₺" for TRY...).
const NARROW_SYMBOL = new Set(["USD", "EUR", "GBP", "JPY", "CNY", "TRY", "INR", "RUB", "BRL", "CHF"]);

/** In right-to-left languages keep numbers/amounts as one left-to-right unit. */
function isolate(text: string, locale: string): string {
  return textDirection(locale) === "rtl" ? `\u2066${text}\u2069` : text;
}

/** Merge Tailwind classes safely (handles conflicting utility classes). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}


/**
 * Format a numeric amount as currency in the active interface language.
 */
export function formatCurrency(
  amount: number,
  currency: string,
  locale: string,
): string {
  const tag = intlTag(locale);
  try {
    return isolate(
      new Intl.NumberFormat(tag, {
        style: "currency",
        currency,
        currencyDisplay: NARROW_SYMBOL.has(currency) ? "narrowSymbol" : "symbol",
        maximumFractionDigits: 2,
      }).format(amount),
      locale,
    );
  } catch {
    // Intl only accepts 3-letter ISO codes; USDT, BTC-style codes etc. land here.
    const number = new Intl.NumberFormat(tag, { maximumFractionDigits: 8 }).format(amount);
    return isolate(`${number}\u00A0${currency}`, locale);
  }
}

/** Format a plain number (e.g. quantity) in the active interface language. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(intlTag(locale), { maximumFractionDigits: 4 }).format(value);
}

/** Format a percentage change, e.g. +4.2% / -1.1% */
export function formatPercent(value: number, locale: string): string {
  return new Intl.NumberFormat(intlTag(locale), {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "always",
  }).format(value / 100);
}

/** Show an ISO date (YYYY-MM-DD...) the way the active language writes dates. */
export function formatDate(iso: string, locale: string): string {
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium" }).format(date);
}

/** "2 years, 3 months" in the active language (Intl handles plurals and wording). */
export function formatDuration(totalMonths: number, locale: string): string {
  const tag = intlTag(locale);
  const unit = (value: number, u: "year" | "month") =>
    new Intl.NumberFormat(tag, { style: "unit", unit: u, unitDisplay: "long" }).format(value);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(unit(years, "year"));
  if (months > 0 || years === 0) parts.push(unit(months, "month"));
  return new Intl.ListFormat(tag, { style: "narrow", type: "unit" }).format(parts);
}

/** Short money label for chart axes, e.g. $22K (no decimals, compact). */
export function formatAxisCurrency(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(intlTag(locale), {
      style: "currency",
      currency,
      currencyDisplay: NARROW_SYMBOL.has(currency) ? "narrowSymbol" : "symbol",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat(intlTag(locale), { notation: "compact", maximumFractionDigits: 1 }).format(amount)}\u00A0${currency}`;
  }
}

/** Short date for chart axes, e.g. "Oct 26". */
export function formatShortDate(iso: string, locale: string): string {
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlTag(locale), { month: "short", day: "numeric" }).format(date);
}

/** Token amounts: plenty of digits for tiny balances, few for big ones (1,234.5 / 0.000123). */
export function formatTokenAmount(value: number, locale: string): string {
  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.0001 ? 6 : 8;
  return new Intl.NumberFormat(intlTag(locale), { maximumFractionDigits: digits }).format(value);
}

/** Token prices need more decimals when they are tiny (memecoins): $0.00001234. */
export function formatPrice(value: number, locale: string): string {
  const digits = value >= 1 ? 2 : value >= 0.01 ? 4 : 8;
  return new Intl.NumberFormat(intlTag(locale), {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(value);
}

/** "5 minutes ago" in the active language. */
export function formatTimeAgo(iso: string, locale: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: "auto" });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(Math.round(seconds / 10) * 10, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}

/** Today's date as YYYY-MM-DD (for file names). */
export function todayIso(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** "3 hours", "2 days", "15 minutes" in the active language (Intl handles the wording). */
export function formatUnit(value: number, unit: "minute" | "hour" | "day", locale: string): string {
  return new Intl.NumberFormat(intlTag(locale), { style: "unit", unit, unitDisplay: "long" }).format(value);
}
