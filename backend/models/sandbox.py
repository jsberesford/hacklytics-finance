from pydantic import BaseModel
from typing import Optional


class HireEntry(BaseModel):
    role: str
    annual_salary: float


class ScenarioParams(BaseModel):
    cut_infra_pct: float = 0
    cut_saas_pct: float = 0
    price_increase_pct: float = 0
    revenue_drop_pct: float = 0
    add_hires: list[HireEntry] = []
    reduce_headcount_n: int = 0


class ScenarioResult(BaseModel):
    scenario: bool = True
    runway_months: float
    runway_delta: float
    avg_burn: float
    burn_delta: float
    confidence_score: int
    runway_projection: list[dict]
