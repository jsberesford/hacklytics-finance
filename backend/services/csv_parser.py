"""CSV → canonical Transaction/Payroll model parser."""
import uuid
import re
from pathlib import Path
from typing import Any

import pandas as pd

from utils.date_utils import parse_date

CATEGORY_KEYWORDS = {
    "payroll": ["payroll", "salary", "wages", "gusto", "adp", "rippling"],
    "infrastructure": ["aws", "amazon web", "gcp", "google cloud", "azure", "heroku", "vercel", "netlify", "cloudflare", "datadog", "sentry"],
    "saas_tools": ["figma", "notion", "slack", "github", "linear", "jira", "hubspot", "salesforce", "zoom", "loom", "shopify", "klaviyo"],
    "marketing": ["google ads", "facebook ads", "meta ads", "twitter ads", "linkedin ads", "mailchimp", "marketing"],
    "legal": ["law", "legal", "attorney", "counsel"],
    "office": ["office", "wework", "coworking", "rent", "utilities"],
    "revenue": ["stripe", "revenue", "mrr", "subscription", "payment received"],
    "investment": ["investment", "wire", "funding", "seed", "series"],
}

TEMPLATES: dict[str, dict[str, Any]] = {
    "bank": {
        "date": ["Date", "date", "Transaction Date", "Posted Date"],
        "amount": ["Amount", "amount", "Debit/Credit", "Transaction Amount"],
        "description": ["Description", "description", "Memo", "Payee"],
        "vendor": ["Description", "description", "Memo", "Payee"],
        "category": ["Category", "category"],
    },
    "stripe": {
        "date": ["Created (UTC)", "Date", "created"],
        "amount": ["Amount", "amount", "gross"],
        "description": ["Description", "description", "type"],
        "vendor": ["Description", "description", "Customer Email"],
        "category": None,
    },
    "payroll": {
        "employee_id": ["Employee ID", "id", "EE ID"],
        "role": ["Job Title", "Title", "Role", "Position"],
        "department": ["Department", "Dept"],
        "annual_salary": ["Annual Salary", "Salary", "Annual Pay"],
        "start_date": ["Start Date", "Hire Date"],
        "pay_frequency": ["Pay Frequency", "Pay Period"],
    },
    "generic": {},
}


def _pick_col(df: pd.DataFrame, candidates: list[str] | None) -> str | None:
    if not candidates:
        return None
    for c in candidates:
        if c in df.columns:
            return c
    return None


def _parse_amount(val: Any) -> float | None:
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return None
    s = str(val).strip().replace(",", "").replace("$", "").replace(" ", "")
    # Parentheses = negative
    if s.startswith("(") and s.endswith(")"):
        s = "-" + s[1:-1]
    try:
        return float(s)
    except ValueError:
        return None


def _infer_category(description: str, amount: float) -> str:
    desc_lower = description.lower()
    if amount > 0:
        return "revenue"
    for cat, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in desc_lower for kw in keywords):
            return cat
    return "other"


def _infer_type(amount: float, category: str) -> str:
    if category == "payroll":
        return "payroll"
    if amount > 0:
        return "revenue"
    return "expense"


def parse_csv(
    filepath: str | Path,
    template: str = "generic",
    column_map: dict[str, str] | None = None,
) -> tuple[list[dict], list[str]]:
    """Parse a CSV file into canonical transaction dicts. Returns (transactions, warnings)."""
    warnings: list[str] = []

    try:
        df = pd.read_csv(filepath, encoding="utf-8-sig", dtype=str)
    except Exception as e:
        return [], [f"Failed to read CSV: {e}"]

    df.columns = [c.strip() for c in df.columns]
    tmpl = TEMPLATES.get(template, {})

    # Handle payroll template separately
    if template == "payroll":
        return _parse_payroll(df, tmpl, column_map, warnings)

    # Resolve column names
    if column_map:
        date_col = column_map.get("date")
        amount_col = column_map.get("amount")
        desc_col = column_map.get("description")
        vendor_col = column_map.get("vendor") or desc_col
        cat_col = column_map.get("category")
    else:
        date_col = _pick_col(df, tmpl.get("date", []))
        amount_col = _pick_col(df, tmpl.get("amount", []))
        desc_col = _pick_col(df, tmpl.get("description", []))
        vendor_col = _pick_col(df, tmpl.get("vendor", [])) or desc_col
        cat_col = _pick_col(df, tmpl.get("category", []))

    if not date_col or date_col not in df.columns:
        return [], ["Could not find a date column. Please use the column mapper."]
    if not amount_col or amount_col not in df.columns:
        return [], ["Could not find an amount column. Please use the column mapper."]

    transactions = []
    for i, row in df.iterrows():
        date_val = parse_date(str(row.get(date_col, "")))
        amount_val = _parse_amount(row.get(amount_col))

        if date_val is None:
            warnings.append(f"Row {i+2}: skipped — unparseable date '{row.get(date_col)}'")
            continue
        if amount_val is None:
            warnings.append(f"Row {i+2}: skipped — unparseable amount '{row.get(amount_col)}'")
            continue

        # Stripe amounts are in cents if > 1000 and no decimal
        if template == "stripe" and abs(amount_val) > 1000:
            amount_val = amount_val / 100

        desc = str(row.get(desc_col, "")) if desc_col else ""
        vendor = str(row.get(vendor_col, desc)) if vendor_col else desc

        if cat_col and cat_col in df.columns:
            raw_cat = str(row.get(cat_col, "other")).lower().strip()
            category = raw_cat if raw_cat in CATEGORY_KEYWORDS else _infer_category(desc, amount_val)
        else:
            category = _infer_category(desc, amount_val)

        txn_type = _infer_type(amount_val, category)

        transactions.append({
            "id": f"txn_{uuid.uuid4().hex[:8]}",
            "date": date_val.isoformat(),
            "amount": amount_val,
            "description": desc[:200],
            "category": category,
            "vendor": vendor[:100],
            "type": txn_type,
            "source": template if template in ["bank", "stripe", "manual"] else "bank",
        })

    return transactions, warnings


def _parse_payroll(
    df: pd.DataFrame,
    tmpl: dict,
    column_map: dict | None,
    warnings: list[str],
) -> tuple[list[dict], list[str]]:
    entries = []
    for i, row in df.iterrows():
        try:
            entries.append({
                "id": f"pay_{uuid.uuid4().hex[:8]}",
                "employee_id": str(row.get("Employee ID", f"emp_{i}")),
                "role": str(row.get("Job Title", row.get("Role", "Employee"))),
                "department": str(row.get("Department", "General")),
                "annual_salary": float(str(row.get("Annual Salary", 0)).replace(",", "").replace("$", "")),
                "start_date": str(row.get("Start Date", "2024-01-01")),
                "end_date": None,
                "pay_frequency": str(row.get("Pay Frequency", "biweekly")).lower(),
                "is_active": True,
            })
        except Exception as e:
            warnings.append(f"Row {i+2}: skipped payroll entry — {e}")
    return entries, warnings
