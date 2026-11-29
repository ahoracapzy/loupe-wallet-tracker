#ifndef LOUPE_ENGINE_H
#define LOUPE_ENGINE_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/*
 * Loupe — native calculation engine (C++)
 *
 * This is the part of the app written in C++, by design: the numeric
 * core that every financial figure in the UI flows through. It knows
 * nothing about accounts, currencies, or dates — it only does math on
 * plain arrays. The "what does this number mean" logic (transaction
 * types, signs, categories) stays in the Rust/TypeScript layers and
 * is handed to this engine as already-signed values.
 *
 * Every function here is pure (no I/O, no allocation surprises) so it
 * is easy to unit test on its own — see native/engine/tests/.
 */

/** Sum of `count` values. Returns 0.0 if count <= 0. */
double loupe_sum(const double* values, int32_t count);

/**
 * Running (cumulative) total of `values`, written into `out`.
 * `out` must have room for `count` doubles.
 * Used for the net-worth-over-time series.
 */
void loupe_cumulative_sum(const double* values, double* out, int32_t count);

/**
 * Converts raw holding values into percentages of the total, written
 * into `out` (0.0–100.0). If the total is 0, every output is 0.
 * Used for the portfolio allocation chart.
 */
void loupe_allocation_percentages(const double* values, double* out, int32_t count);

/**
 * Compound Annual Growth Rate between two points in time.
 * `years` must be > 0 and `begin_value` must be > 0, otherwise returns 0.0.
 * Used on the performance page.
 */
double loupe_cagr(double begin_value, double end_value, double years);

/** Simple percentage change from `begin_value` to `end_value`. */
double loupe_percent_change(double begin_value, double end_value);

/**
 * Dot product of two equal-length arrays: sum(a[i] * b[i]).
 * Used to convert many balances into the base currency in one pass
 * (a = balances, b = exchange rates) and to value holdings
 * (a = quantities, b = current prices).
 */
double loupe_dot(const double* a, const double* b, int32_t count);

/**
 * Maximum drawdown of a series: the largest peak-to-trough drop,
 * as a positive percentage (e.g. 25.0 means "fell 25% from a peak").
 * Returns 0.0 for fewer than 2 points or if there is never a drop.
 */
double loupe_max_drawdown(const double* values, int32_t count);

/**
 * Months needed to reach `target`, starting from `current`, adding
 * `monthly` every month, with `annual_rate_pct` yearly growth applied
 * monthly (0 = no growth). Returns 0 if already reached and -1.0 if it
 * can't be reached within 100 years.
 */
double loupe_months_to_goal(double current, double target, double monthly, double annual_rate_pct);

#ifdef __cplusplus
}
#endif

#endif // LOUPE_ENGINE_H
