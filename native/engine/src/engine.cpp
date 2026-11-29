#include "loupe_engine.h"
#include <cmath>

double loupe_sum(const double* values, int32_t count) {
    if (values == nullptr || count <= 0) {
        return 0.0;
    }
    double total = 0.0;
    for (int32_t i = 0; i < count; ++i) {
        total += values[i];
    }
    return total;
}

void loupe_cumulative_sum(const double* values, double* out, int32_t count) {
    if (values == nullptr || out == nullptr || count <= 0) {
        return;
    }
    double running = 0.0;
    for (int32_t i = 0; i < count; ++i) {
        running += values[i];
        out[i] = running;
    }
}

void loupe_allocation_percentages(const double* values, double* out, int32_t count) {
    if (values == nullptr || out == nullptr || count <= 0) {
        return;
    }
    const double total = loupe_sum(values, count);
    for (int32_t i = 0; i < count; ++i) {
        out[i] = (total == 0.0) ? 0.0 : (values[i] / total) * 100.0;
    }
}

double loupe_cagr(double begin_value, double end_value, double years) {
    if (begin_value <= 0.0 || years <= 0.0) {
        return 0.0;
    }
    // (end / begin) ^ (1 / years) - 1, expressed as a percentage
    const double ratio = end_value / begin_value;
    const double growth = std::pow(ratio, 1.0 / years);
    return (growth - 1.0) * 100.0;
}

double loupe_percent_change(double begin_value, double end_value) {
    if (begin_value == 0.0) {
        return 0.0;
    }
    return ((end_value - begin_value) / begin_value) * 100.0;
}

double loupe_dot(const double* a, const double* b, int32_t count) {
    if (a == nullptr || b == nullptr || count <= 0) {
        return 0.0;
    }
    double total = 0.0;
    for (int32_t i = 0; i < count; ++i) {
        total += a[i] * b[i];
    }
    return total;
}

double loupe_max_drawdown(const double* values, int32_t count) {
    if (values == nullptr || count < 2) {
        return 0.0;
    }
    double peak = values[0];
    double worst = 0.0;
    for (int32_t i = 1; i < count; ++i) {
        if (values[i] > peak) {
            peak = values[i];
        } else if (peak > 0.0) {
            const double drop = (peak - values[i]) / peak * 100.0;
            if (drop > worst) {
                worst = drop;
            }
        }
    }
    return worst;
}

double loupe_months_to_goal(double current, double target, double monthly, double annual_rate_pct) {
    if (current >= target) {
        return 0.0;
    }
    const double monthly_rate = std::pow(1.0 + annual_rate_pct / 100.0, 1.0 / 12.0) - 1.0;
    const int32_t max_months = 1200;  // 100 years
    double balance = current;
    for (int32_t month = 1; month <= max_months; ++month) {
        balance = balance * (1.0 + monthly_rate) + monthly;
        if (balance >= target) {
            return static_cast<double>(month);
        }
    }
    return -1.0;
}
