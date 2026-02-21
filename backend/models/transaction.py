from pydantic import BaseModel
from typing import Literal

TransactionType = Literal["expense", "revenue", "transfer", "payroll"]
TransactionCategory = Literal[
    "payroll", "infrastructure", "saas_tools", "marketing",
    "office", "legal", "revenue", "investment", "other"
]
TransactionSource = Literal["bank", "stripe", "payroll", "manual"]


class Transaction(BaseModel):
    id: str
    date: str
    amount: float
    description: str
    category: TransactionCategory
    vendor: str
    type: TransactionType
    source: TransactionSource
