"""Heuristic silent leak finder — no ML, pure rule-based detection."""
from collections import defaultdict
from statistics import mean, stdev


def find_leaks(transactions: list[dict]) -> list[dict]:
    leaks = []
    expenses = [t for t in transactions if t["amount"] < 0]

    vendor_groups: dict[str, list[dict]] = defaultdict(list)
    for t in expenses:
        vendor = (t.get("vendor") or t.get("description") or "Unknown").strip()
        vendor_groups[vendor].append(t)

    for vendor, txns in vendor_groups.items():
        amounts = [abs(t["amount"]) for t in txns]
        avg_amount = mean(amounts)

        # Rule 1: Recurring subscription (consistent amount, 2+ occurrences)
        if len(txns) >= 2:
            sd = stdev(amounts) if len(amounts) > 1 else 0
            cv = sd / avg_amount if avg_amount > 0 else 0
            if cv < 0.15 and avg_amount > 50:
                leaks.append({
                    "type": "recurring_subscription",
                    "vendor": vendor,
                    "monthly_cost": round(avg_amount, 2),
                    "occurrences": len(txns),
                    "flag": "Recurring charge — review if still needed",
                })

        # Rule 2: Spike — latest charge > 2x historical avg
        if len(txns) >= 3:
            historical_avg = mean(amounts[:-1])
            latest = amounts[-1]
            if latest > historical_avg * 2 and latest > 100:
                leaks.append({
                    "type": "spike",
                    "vendor": vendor,
                    "latest_amount": round(latest, 2),
                    "historical_avg": round(historical_avg, 2),
                    "occurrences": len(txns),
                    "flag": f"Latest charge is {latest/historical_avg:.1f}x historical average",
                })

        # Rule 3: High frequency (> 4 charges from same vendor in any single month)
        month_counts: dict[str, int] = defaultdict(int)
        for t in txns:
            mk = t["date"][:7]
            month_counts[mk] += 1
        for month, count in month_counts.items():
            if count > 4:
                leaks.append({
                    "type": "high_frequency",
                    "vendor": vendor,
                    "month": month,
                    "count": count,
                    "monthly_cost": round(sum(abs(t["amount"]) for t in txns if t["date"][:7] == month), 2),
                    "flag": f"{count} charges in {month} — unusually high frequency",
                })

    # Rule 4: Uncategorized spend > 15% of total
    total = sum(abs(t["amount"]) for t in expenses)
    uncategorized = sum(abs(t["amount"]) for t in expenses if t.get("category") == "other")
    if total > 0 and uncategorized / total > 0.15:
        pct = round(uncategorized / total * 100)
        leaks.append({
            "type": "uncategorized_spend",
            "vendor": "Multiple vendors",
            "monthly_cost": round(uncategorized, 2),
            "occurrences": len([t for t in expenses if t.get("category") == "other"]),
            "flag": f"{pct}% of spend is uncategorized — review for hidden costs",
        })

    # Deduplicate by vendor+type
    seen = set()
    unique_leaks = []
    for leak in leaks:
        key = (leak["vendor"], leak["type"])
        if key not in seen:
            seen.add(key)
            unique_leaks.append(leak)

    return unique_leaks
