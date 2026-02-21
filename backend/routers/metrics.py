"""Metrics endpoints — summary, breakdown, runway projection."""
from fastapi import APIRouter, Query

from services.metrics_engine import compute_metrics
from utils.data_store import read_config, read_payroll, read_transactions

router = APIRouter()


@router.get("/metrics/summary")
def metrics_summary(months: int = Query(default=6, ge=1, le=24)):
    transactions = read_transactions()
    payroll = read_payroll()
    config = read_config()
    return compute_metrics(transactions, payroll, config, lookback_months=months)


@router.get("/metrics/breakdown")
def metrics_breakdown():
    transactions = read_transactions()
    payroll = read_payroll()
    config = read_config()
    result = compute_metrics(transactions, payroll, config)
    return result["expense_breakdown"]


@router.get("/metrics/runway")
def metrics_runway():
    transactions = read_transactions()
    payroll = read_payroll()
    config = read_config()
    result = compute_metrics(transactions, payroll, config)
    return {
        "runway_months": result["runway_months"],
        "runway_projection": result["runway_projection"],
        "confidence_score": result["confidence_score"],
    }
