"""LLM Q&A endpoint."""
from fastapi import APIRouter
from pydantic import BaseModel

from services.llm_service import ask
from services.metrics_engine import compute_metrics
from utils.data_store import read_config, read_payroll, read_transactions

router = APIRouter()


class AskRequest(BaseModel):
    question: str


@router.post("/llm/ask")
def llm_ask(req: AskRequest):
    transactions = read_transactions()
    payroll = read_payroll()
    config = read_config()
    metrics = compute_metrics(transactions, payroll, config)
    return ask(req.question, metrics)
