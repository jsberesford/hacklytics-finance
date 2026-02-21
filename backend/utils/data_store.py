"""Read/write JSON data files for persistent storage (no database needed)."""
import json
import os
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).parent.parent / "data"
DATA_DIR.mkdir(exist_ok=True)

TRANSACTIONS_FILE = DATA_DIR / "transactions.json"
PAYROLL_FILE = DATA_DIR / "payroll.json"
CONFIG_FILE = DATA_DIR / "config.json"

DEFAULT_CONFIG = {
    "company_name": "Your Company",
    "founded_date": "2023-01-01",
    "current_cash": 0.0,
    "monthly_revenue": 0.0,
    "growth_assumption_pct": 5.0,
    "headcount": 0,
    "fiscal_year_start_month": 1,
    "cash_source": "manual",
}


def _read(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return default


def _write(path: Path, data: Any) -> None:
    with open(path, "w") as f:
        json.dump(data, f, indent=2, default=str)


def read_transactions() -> list[dict]:
    return _read(TRANSACTIONS_FILE, [])


def write_transactions(data: list[dict]) -> None:
    _write(TRANSACTIONS_FILE, data)


def read_payroll() -> list[dict]:
    return _read(PAYROLL_FILE, [])


def write_payroll(data: list[dict]) -> None:
    _write(PAYROLL_FILE, data)


def read_config() -> dict:
    stored = _read(CONFIG_FILE, {})
    return {**DEFAULT_CONFIG, **stored}


def write_config(data: dict) -> None:
    _write(CONFIG_FILE, data)


def clear_all() -> None:
    for f in [TRANSACTIONS_FILE, PAYROLL_FILE]:
        if f.exists():
            f.unlink()
