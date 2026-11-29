import { invoke } from "@tauri-apps/api/core";

/**
 * One place for every call into the C++ engine.
 *
 * Inside the real desktop app (Tauri) each function calls the Rust command,
 * which calls the C++ engine. In a plain browser (used only for
 * previewing the look of the app) there is no Rust/C++, so the same math
 * runs in JavaScript instead. The numbers are identical — the native
 * engine is covered by tests in native/engine/tests.
 */
const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

async function call<T>(command: string, args: Record<string, unknown>, fallback: () => T): Promise<T> {
  if (inTauri) return invoke<T>(command, args);
  return fallback();
}

export function sum(values: number[]): Promise<number> {
  if (values.length === 0) return Promise.resolve(0);
  return call("sum_values", { values }, () => values.reduce((a, b) => a + b, 0));
}

export function cumulativeSum(values: number[]): Promise<number[]> {
  if (values.length === 0) return Promise.resolve([]);
  return call("cumulative_sum", { values }, () => {
    let running = 0;
    return values.map((v) => (running += v));
  });
}

export function allocationPercentages(values: number[]): Promise<number[]> {
  if (values.length === 0) return Promise.resolve([]);
  return call("allocation_percentages", { values }, () => {
    const total = values.reduce((a, b) => a + b, 0);
    return values.map((v) => (total === 0 ? 0 : (v / total) * 100));
  });
}

export function cagr(beginValue: number, endValue: number, years: number): Promise<number> {
  return call("cagr", { beginValue, endValue, years }, () =>
    beginValue <= 0 || years <= 0 ? 0 : (Math.pow(endValue / beginValue, 1 / years) - 1) * 100,
  );
}

export function percentChange(beginValue: number, endValue: number): Promise<number> {
  return call("percent_change", { beginValue, endValue }, () =>
    beginValue === 0 ? 0 : ((endValue - beginValue) / beginValue) * 100,
  );
}

/** sum(a[i] * b[i]) — currency conversion and holding valuation. */
export function dotProduct(a: number[], b: number[]): Promise<number> {
  const n = Math.min(a.length, b.length);
  if (n === 0) return Promise.resolve(0);
  return call("dot_product", { a: a.slice(0, n), b: b.slice(0, n) }, () => {
    let total = 0;
    for (let i = 0; i < n; i++) total += a[i] * b[i];
    return total;
  });
}

/** Largest peak-to-trough drop, as a positive percentage. */
export function maxDrawdown(values: number[]): Promise<number> {
  if (values.length < 2) return Promise.resolve(0);
  return call("max_drawdown", { values }, () => {
    let peak = values[0];
    let worst = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i] > peak) peak = values[i];
      else if (peak > 0) worst = Math.max(worst, ((peak - values[i]) / peak) * 100);
    }
    return worst;
  });
}

/** Months until `target` is reached; 0 = already there, -1 = not within 100 years. */
export function monthsToGoal(
  current: number,
  target: number,
  monthly: number,
  annualRatePct: number,
): Promise<number> {
  return call("months_to_goal", { current, target, monthly, annualRatePct }, () => {
    if (current >= target) return 0;
    const r = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;
    let balance = current;
    for (let m = 1; m <= 1200; m++) {
      balance = balance * (1 + r) + monthly;
      if (balance >= target) return m;
    }
    return -1;
  });
}
