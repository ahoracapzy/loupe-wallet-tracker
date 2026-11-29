// Standalone test for the Loupe calculation engine.
// Build & run manually with:
//   g++ -std=c++17 -I../include ../src/engine.cpp engine_test.cpp -o engine_test
//   ./engine_test
#include "loupe_engine.h"
#include <cassert>
#include <cmath>
#include <cstdio>

static bool approx(double a, double b, double eps = 1e-6) {
    return std::fabs(a - b) < eps;
}

int main() {
    // loupe_sum
    {
        double values[] = {100.0, -40.0, 25.5};
        assert(approx(loupe_sum(values, 3), 85.5));
        assert(approx(loupe_sum(nullptr, 0), 0.0));
    }

    // loupe_cumulative_sum (net worth over time)
    {
        double values[] = {1000.0, -200.0, 500.0, -50.0};
        double out[4] = {0};
        loupe_cumulative_sum(values, out, 4);
        assert(approx(out[0], 1000.0));
        assert(approx(out[1], 800.0));
        assert(approx(out[2], 1300.0));
        assert(approx(out[3], 1250.0));
    }

    // loupe_allocation_percentages (portfolio allocation)
    {
        double values[] = {300.0, 100.0, 600.0};
        double out[3] = {0};
        loupe_allocation_percentages(values, out, 3);
        assert(approx(out[0], 30.0));
        assert(approx(out[1], 10.0));
        assert(approx(out[2], 60.0));

        // all-zero total should not divide by zero
        double zeros[2] = {0.0, 0.0};
        double zeroOut[2] = {0};
        loupe_allocation_percentages(zeros, zeroOut, 2);
        assert(approx(zeroOut[0], 0.0));
        assert(approx(zeroOut[1], 0.0));
    }

    // loupe_cagr
    {
        // Doubling over 1 year => 100% CAGR
        assert(approx(loupe_cagr(1000.0, 2000.0, 1.0), 100.0, 1e-4));
        // Invalid inputs return 0
        assert(approx(loupe_cagr(0.0, 2000.0, 1.0), 0.0));
        assert(approx(loupe_cagr(1000.0, 2000.0, 0.0), 0.0));
    }

    // loupe_percent_change
    {
        assert(approx(loupe_percent_change(100.0, 150.0), 50.0));
        assert(approx(loupe_percent_change(0.0, 150.0), 0.0));
    }

    // loupe_dot
    {
        double a[] = {10.0, 2.0, 5.0};
        double b[] = {1.0, 60000.0, 0.5};
        assert(approx(loupe_dot(a, b, 3), 10.0 + 120000.0 + 2.5));
        assert(approx(loupe_dot(nullptr, b, 3), 0.0));
        assert(approx(loupe_dot(a, b, 0), 0.0));
    }

    // loupe_max_drawdown
    {
        double v[] = {100.0, 120.0, 90.0, 110.0, 60.0, 130.0};
        // peak 120 -> trough 60 = 50%
        assert(approx(loupe_max_drawdown(v, 6), 50.0));
        double up[] = {1.0, 2.0, 3.0};
        assert(approx(loupe_max_drawdown(up, 3), 0.0));
        assert(approx(loupe_max_drawdown(up, 1), 0.0));
    }

    // loupe_months_to_goal
    {
        // already there
        assert(approx(loupe_months_to_goal(500.0, 400.0, 10.0, 0.0), 0.0));
        // no growth: (1000-0)/100 = 10 months
        assert(approx(loupe_months_to_goal(0.0, 1000.0, 100.0, 0.0), 10.0));
        // growth makes it faster than no growth
        double with = loupe_months_to_goal(1000.0, 5000.0, 100.0, 12.0);
        double without = loupe_months_to_goal(1000.0, 5000.0, 100.0, 0.0);
        assert(with > 0.0 && with < without);
        // unreachable: no contribution, no growth
        assert(approx(loupe_months_to_goal(100.0, 1000.0, 0.0, 0.0), -1.0));
    }

    std::printf("All loupe_engine tests passed.\n");
    return 0;
}
