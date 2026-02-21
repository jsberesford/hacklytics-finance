"""Pure metrics computation engine. No side effects — takes data, returns metrics dict."""
from collections import defaultdict
from datetime import date, datetime
from statistics import mean, stdev
from typing import Any

from utils.date_utils import month_key, offset_month


EXPENSE_CATEGORIES = ["payroll", "infrastructure", "saas_tools", "marketing", "office", "legal", "other"]


def compute_metrics(
    transactions: list[dict],
    payroll: list[dict],
    config: dict,
    lookback_months: int = 6,
) -> dict:
    today = date.today()

    # --- Separate revenue and expenses ---
    expenses = [t for t in transactions if t["amount"] < 0]
    revenues = [t for t in transactions if t["amount"] > 0 and t["type"] == "revenue"]

    # --- Group by month ---
    expense_by_month: dict[str, float] = defaultdict(float)
    revenue_by_month: dict[str, float] = defaultdict(float)
    expense_by_cat_month: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))

    for t in expenses:
        mk = t["date"][:7]
        expense_by_month[mk] += abs(t["amount"])
        expense_by_cat_month[mk][t["category"]] += abs(t["amount"])

    for t in revenues:
        mk = t["date"][:7]
        revenue_by_month[mk] += t["amount"]

    # All months present in data
    all_months = sorted(set(list(expense_by_month.keys()) + list(revenue_by_month.keys())))

    # Restrict to lookback window; fall back to all months if data is older
    cutoff_month = offset_month(today, -lookback_months)
    recent_months = [m for m in all_months if m >= cutoff_month]
    if not recent_months:
        recent_months = all_months[-lookback_months:]

    # --- Burn by month ---
    burn_by_month = []
    for m in all_months:
        gross = expense_by_month.get(m, 0)
        rev = revenue_by_month.get(m, 0)
        burn_by_month.append({
            "month": m,
            "gross_burn": round(gross, 2),
            "revenue": round(rev, 2),
            "net_burn": round(gross - rev, 2),
        })

    # --- Average burn (recent months only) ---
    recent_gross = [expense_by_month.get(m, 0) for m in recent_months]
    recent_rev = [revenue_by_month.get(m, 0) for m in recent_months]

    avg_gross_burn = mean(recent_gross) if recent_gross else 0
    avg_revenue = mean(recent_rev) if recent_rev else config.get("monthly_revenue", 0)
    avg_net_burn = avg_gross_burn - avg_revenue

    # --- Current cash ---
    current_cash = config.get("current_cash", 0)
    cash_source = config.get("cash_source", "manual")

    # --- Runway ---
    if avg_net_burn <= 0:
        runway_months = 9999.0
    else:
        runway_months = round(current_cash / avg_net_burn, 1)

    # --- Confidence score ---
    confidence = 100
    if len(recent_months) < 3:
        confidence -= 15
    if not revenues:
        confidence -= 10
    if len(recent_gross) >= 2:
        burn_stdev = stdev(recent_gross)
        cv = burn_stdev / avg_gross_burn if avg_gross_burn > 0 else 0
        if cv > 0.3:
            confidence -= 10
    if recent_gross and recent_gross[-1] > avg_gross_burn * 1.5:
        confidence -= 5
    if cash_source == "manual":
        confidence -= 10
    confidence = max(10, confidence)

    # --- Revenue trend ---
    rev_by_month_list = []
    for m in all_months:
        rev_by_month_list.append({
            "month": m,
            "amount": round(revenue_by_month.get(m, 0), 2),
            "type": "mrr",
        })

    mom_growth = 0.0
    if len(rev_by_month_list) >= 2:
        prev = rev_by_month_list[-2]["amount"]
        curr = rev_by_month_list[-1]["amount"]
        if prev > 0:
            mom_growth = round((curr - prev) / prev * 100, 1)

    # --- Expense breakdown (recent avg) ---
    breakdown: dict[str, float] = defaultdict(float)
    for m in recent_months:
        for cat, amt in expense_by_cat_month.get(m, {}).items():
            breakdown[cat] += amt
    n = max(len(recent_months), 1)
    expense_breakdown = {cat: round(breakdown.get(cat, 0) / n, 2) for cat in EXPENSE_CATEGORIES}

    # --- Runway projection ---
    growth_rate = config.get("growth_assumption_pct", 5.0)
    runway_projection = _project_runway(current_cash, avg_gross_burn, avg_revenue, growth_rate)

    # --- Sankey data ---
    total_period_rev = sum(revenue_by_month.get(m, 0) for m in recent_months)
    total_period_exp = {cat: sum(expense_by_cat_month.get(m, {}).get(cat, 0) for m in recent_months) for cat in EXPENSE_CATEGORIES}
    sankey = _build_sankey(total_period_rev, total_period_exp)

    # --- Alerts ---
    alerts = _compute_alerts(runway_months, recent_gross, avg_gross_burn, mom_growth, expense_breakdown, revenues)

    # --- Leaks ---
    from services.leak_finder import find_leaks
    leaks = find_leaks(transactions)

    return {
        "company_name": config.get("company_name", "Your Company"),
        "as_of_date": today.isoformat(),
        "current_cash": current_cash,
        "runway_months": runway_months,
        "confidence_score": confidence,
        "avg_monthly_burn": round(avg_net_burn, 2),
        "gross_monthly_burn": round(avg_gross_burn, 2),
        "avg_monthly_revenue": round(avg_revenue, 2),
        "mom_revenue_growth_pct": mom_growth,
        "burn_by_month": burn_by_month,
        "expense_breakdown": expense_breakdown,
        "revenue_by_month": rev_by_month_list,
        "runway_projection": runway_projection,
        "sankey": sankey,
        "alerts": alerts,
        "leaks": leaks,
    }


def _project_runway(
    current_cash: float,
    avg_gross_burn: float,
    avg_revenue: float,
    growth_rate: float,
    months: int = 24,
) -> list[dict]:
    today = date.today()
    projection = []
    cash = current_cash
    revenue = avg_revenue
    for m in range(months):
        net_burn = avg_gross_burn - revenue
        cash -= net_burn
        revenue *= (1 + growth_rate / 100)
        projection.append({
            "month": offset_month(today, m + 1),
            "cash": round(max(cash, 0), 2),
            "projected": True,
        })
        if cash <= 0:
            break
    return projection


def _build_sankey(total_revenue: float, total_expenses: dict[str, float]) -> dict:
    nodes = [{"id": "Revenue"}]
    links = []

    category_labels = {
        "payroll": "Payroll",
        "infrastructure": "Infrastructure",
        "saas_tools": "SaaS Tools",
        "marketing": "Marketing",
        "office": "Office",
        "legal": "Legal",
        "other": "Other",
    }

    total_exp = sum(total_expenses.values())
    net_cash_value = max(total_revenue, total_exp)

    nodes.append({"id": "Net Cash"})

    if total_revenue > 0:
        links.append({"source": "Revenue", "target": "Net Cash", "value": round(total_revenue, 2)})

    for cat, amt in total_expenses.items():
        if amt > 0:
            label = category_labels.get(cat, cat.title())
            nodes.append({"id": label})
            links.append({"source": "Net Cash", "target": label, "value": round(amt, 2)})

    return {"nodes": nodes, "links": links}


def _compute_alerts(
    runway_months: float,
    recent_gross: list[float],
    avg_gross_burn: float,
    mom_growth: float,
    expense_breakdown: dict,
    revenues: list,
) -> list[dict]:
    alerts = []

    if runway_months < 3:
        alerts.append({"id": "VERY_LOW_RUNWAY", "severity": "critical", "message": f"CRITICAL: Less than 3 months runway ({runway_months:.1f} mo)"})
    elif runway_months < 6:
        alerts.append({"id": "LOW_RUNWAY", "severity": "critical", "message": f"Runway below 6 months ({runway_months:.1f} mo)"})

    if recent_gross and recent_gross[-1] > avg_gross_burn * 1.3:
        pct = round((recent_gross[-1] / avg_gross_burn - 1) * 100)
        alerts.append({"id": "BURN_ACCELERATING", "severity": "warning", "message": f"Burn rate accelerating — up {pct}% vs 3-month avg"})

    if mom_growth < -10:
        alerts.append({"id": "REVENUE_DECLINING", "severity": "warning", "message": f"Revenue declined {abs(mom_growth):.1f}% MoM"})

    total_exp = sum(expense_breakdown.values())
    payroll = expense_breakdown.get("payroll", 0)
    if total_exp > 0 and payroll / total_exp > 0.75:
        pct = round(payroll / total_exp * 100)
        alerts.append({"id": "HIGH_PAYROLL_RATIO", "severity": "info", "message": f"Payroll is {pct}% of total expenses"})

    if not revenues:
        alerts.append({"id": "NO_REVENUE", "severity": "warning", "message": "No revenue data detected"})

    return alerts
