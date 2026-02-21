"""Scenario sandbox simulation endpoint."""
from fastapi import APIRouter

from models.sandbox import ScenarioParams
from services.metrics_engine import compute_metrics
from services.scenario_engine import simulate
from utils.data_store import read_config, read_payroll, read_transactions

router = APIRouter()


@router.post("/sandbox/simulate")
def sandbox_simulate(params: ScenarioParams):
    transactions = read_transactions()
    payroll = read_payroll()
    config = read_config()
    baseline = compute_metrics(transactions, payroll, config)
    return simulate(baseline, params.model_dump())
