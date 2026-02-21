"""Company config endpoints."""
from fastapi import APIRouter
from pydantic import BaseModel

from utils.data_store import read_config, write_config

router = APIRouter()


class CompanyConfig(BaseModel):
    company_name: str = "Your Company"
    founded_date: str = "2023-01-01"
    current_cash: float = 0.0
    monthly_revenue: float = 0.0
    growth_assumption_pct: float = 5.0
    headcount: int = 0
    fiscal_year_start_month: int = 1
    cash_source: str = "manual"


@router.get("/config")
def get_config():
    return read_config()


@router.post("/config")
def update_config(cfg: CompanyConfig):
    data = cfg.model_dump()
    write_config(data)
    return data
