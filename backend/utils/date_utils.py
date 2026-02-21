"""Date helper utilities."""
from datetime import date, datetime
from dateutil.relativedelta import relativedelta


def parse_date(s: str) -> date | None:
    formats = ["%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%d/%m/%Y", "%Y/%m/%d"]
    for fmt in formats:
        try:
            return datetime.strptime(s.strip(), fmt).date()
        except (ValueError, AttributeError):
            continue
    return None


def month_key(d: date) -> str:
    return d.strftime("%Y-%m")


def offset_month(d: date, months: int) -> str:
    return (d + relativedelta(months=months)).strftime("%Y-%m")
