"""Scenario sandbox engine — applies multipliers to baseline metrics."""
from services.metrics_engine import _project_runway


def simulate(baseline: dict, params: dict) -> dict:
    cut_infra = params.get("cut_infra_pct", 0) / 100
    cut_saas = params.get("cut_saas_pct", 0) / 100
    price_increase = params.get("price_increase_pct", 0) / 100
    revenue_drop = params.get("revenue_drop_pct", 0) / 100
    add_hires = params.get("add_hires", [])
    reduce_headcount = params.get("reduce_headcount_n", 0)

    breakdown = baseline.get("expense_breakdown", {})
    base_gross_burn = baseline.get("gross_monthly_burn", 0)
    base_revenue = baseline.get("avg_monthly_revenue", 0)
    current_cash = baseline.get("current_cash", 0)

    # Adjust burn
    infra_saving = breakdown.get("infrastructure", 0) * cut_infra
    saas_saving = breakdown.get("saas_tools", 0) * cut_saas

    hire_cost = sum(h.get("annual_salary", 0) / 12 for h in add_hires)

    # Estimate per-head payroll cost for headcount reduction
    payroll = breakdown.get("payroll", 0)
    headcount = baseline.get("headcount", 1) or 1
    per_head_monthly = payroll / headcount if headcount > 0 else 0
    headcount_saving = per_head_monthly * reduce_headcount

    new_gross_burn = base_gross_burn - infra_saving - saas_saving - headcount_saving + hire_cost
    new_gross_burn = max(new_gross_burn, 0)

    # Adjust revenue
    new_revenue = base_revenue * (1 + price_increase) * (1 - revenue_drop)
    new_revenue = max(new_revenue, 0)

    new_net_burn = new_gross_burn - new_revenue
    base_net_burn = baseline.get("avg_monthly_burn", 0)

    if new_net_burn <= 0:
        new_runway = 9999.0
    else:
        new_runway = round(current_cash / new_net_burn, 1)

    base_runway = baseline.get("runway_months", 0)
    runway_delta = round(new_runway - base_runway, 1) if new_runway < 9999 else 9999

    # Confidence: slightly lower for scenarios
    confidence = max(baseline.get("confidence_score", 70) - 5, 10)

    projection = _project_runway(current_cash, new_gross_burn, new_revenue, 5.0)

    return {
        "scenario": True,
        "runway_months": new_runway,
        "runway_delta": runway_delta,
        "avg_burn": round(new_net_burn, 2),
        "burn_delta": round(new_net_burn - base_net_burn, 2),
        "confidence_score": confidence,
        "runway_projection": projection,
    }
