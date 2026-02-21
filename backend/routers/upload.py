"""Handles CSV upload, data status, and data reset."""
import json
import tempfile
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from services.csv_parser import parse_csv
from utils.data_store import (
    clear_all, read_transactions, write_payroll, write_transactions,
)

router = APIRouter()


@router.post("/upload")
async def upload_csv(
    file: UploadFile = File(...),
    template: str = Form("generic"),
    column_map: str = Form(None),
):
    col_map = json.loads(column_map) if column_map else None

    with tempfile.NamedTemporaryFile(delete=False, suffix=".csv") as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        transactions, warnings = parse_csv(tmp_path, template=template, column_map=col_map)
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    if not transactions and warnings:
        raise HTTPException(status_code=422, detail={"errors": warnings})

    if template == "payroll":
        write_payroll(transactions)
        return {
            "status": "success",
            "rows_imported": len(transactions),
            "date_range": None,
            "warnings": warnings,
            "preview": transactions[:5],
        }

    # Merge with existing transactions
    existing = read_transactions()
    existing_ids = {t["id"] for t in existing}
    new_txns = [t for t in transactions if t["id"] not in existing_ids]
    write_transactions(existing + new_txns)

    dates = sorted(t["date"] for t in transactions)
    return {
        "status": "success",
        "rows_imported": len(new_txns),
        "date_range": {"start": dates[0], "end": dates[-1]} if dates else None,
        "warnings": warnings,
        "preview": transactions[:10],
    }


@router.get("/data/status")
def data_status():
    txns = read_transactions()
    dates = sorted(t["date"] for t in txns) if txns else []
    return {
        "has_transactions": len(txns) > 0,
        "has_payroll": False,
        "has_revenue": any(t["type"] == "revenue" for t in txns),
        "transaction_count": len(txns),
        "date_range": {"start": dates[0], "end": dates[-1]} if dates else None,
        "last_updated": None,
    }


@router.post("/data/reset")
def reset_data():
    clear_all()
    return {"status": "cleared"}
