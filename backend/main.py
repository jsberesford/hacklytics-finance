"""Hacklytics Finance API — FastAPI entry point."""
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from routers import config, llm, metrics, sandbox, upload

app = FastAPI(title="Hacklytics Finance API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(metrics.router, prefix="/api")
app.include_router(sandbox.router, prefix="/api")
app.include_router(llm.router, prefix="/api")
app.include_router(config.router, prefix="/api")


@app.on_event("startup")
async def load_demo_data():
    """Auto-load demo data if no transactions exist yet."""
    from utils.data_store import read_config, read_transactions, write_config, write_transactions
    from services.csv_parser import parse_csv

    existing = read_transactions()
    if not existing:
        demo_path = Path(__file__).parent / "data" / "demo" / "demo_saas_startup.csv"
        if demo_path.exists():
            txns, _ = parse_csv(str(demo_path), template="bank")
            write_transactions(txns)

    cfg = read_config()
    if cfg.get("current_cash", 0) == 0:
        write_config({
            **cfg,
            "company_name": "Acme Corp",
            "current_cash": 1250000,
            "monthly_revenue": 45000,
            "growth_assumption_pct": 5.0,
            "headcount": 12,
        })


@app.get("/")
def root():
    return {"status": "ok", "message": "Hacklytics Finance API"}
