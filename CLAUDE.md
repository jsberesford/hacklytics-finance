# CLAUDE.md — Agent Operating Manual
## Hacklytics Finance | 16-Hour Hackathon Build

> This file is the single source of truth for any AI agent (Claude, Cursor, Copilot) working on this codebase.
> Read this file completely before writing any code. Follow every rule exactly.

---

## 1. Stack (Locked — Do Not Change)

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend framework | Next.js | 14 (App Router) |
| Frontend language | TypeScript | 5.x |
| Frontend styling | Tailwind CSS | 3.x |
| Frontend charts | Recharts | 2.x |
| Frontend Sankey | @nivo/sankey | latest |
| Frontend state | React useState / useContext | (no Redux) |
| Frontend HTTP | fetch (native) + SWR | latest |
| Backend framework | FastAPI | 0.110+ |
| Backend language | Python | 3.11+ |
| Backend data | Local JSON files | (no database) |
| Backend CSV parsing | pandas | 2.x |
| Backend validation | Pydantic v2 | 2.x |
| LLM | OpenAI `gpt-4o-mini` | via openai SDK |
| Package manager (FE) | npm | latest |
| Package manager (BE) | pip + requirements.txt | — |

**Do not add new major dependencies without a comment explaining why.**

---

## 2. Folder Structure (Locked)

```
hacklytics-finance/
├── CLAUDE.md                    ← this file
├── HACKATHON_SPEC.md            ← product spec
├── hackathon-spec.md            ← original brief
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── next.config.ts
│   ├── .env.local.example       ← copy to .env.local, add OPENAI_API_KEY
│   ├── public/
│   │   └── demo-metrics.json    ← fallback static payload for demo
│   └── src/
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx                  ← /  (Dashboard)
│       │   ├── upload/
│       │   │   └── page.tsx              ← /upload
│       │   ├── sandbox/
│       │   │   └── page.tsx              ← /sandbox
│       │   ├── cashflow/
│       │   │   └── page.tsx              ← /cashflow
│       │   ├── leaks/
│       │   │   └── page.tsx              ← /leaks
│       │   └── ask/
│       │       └── page.tsx              ← /ask
│       ├── components/
│       │   ├── layout/
│       │   │   ├── AppShell.tsx
│       │   │   ├── Sidebar.tsx
│       │   │   └── Header.tsx
│       │   ├── dashboard/
│       │   │   ├── RunwayCard.tsx
│       │   │   ├── BurnRateCard.tsx
│       │   │   ├── RevenueCard.tsx
│       │   │   ├── CashBalanceCard.tsx
│       │   │   ├── RunwayTimelineChart.tsx
│       │   │   ├── BurnRateChart.tsx
│       │   │   ├── RevenueTrendChart.tsx
│       │   │   ├── ExpenseBreakdownChart.tsx
│       │   │   └── AlertsBanner.tsx
│       │   ├── upload/
│       │   │   ├── FileDropzone.tsx
│       │   │   ├── TemplateSelector.tsx
│       │   │   ├── ColumnMapper.tsx
│       │   │   ├── UploadPreview.tsx
│       │   │   └── CompanyConfigForm.tsx
│       │   ├── sandbox/
│       │   │   ├── ScenarioPanel.tsx
│       │   │   ├── ScenarioResultCard.tsx
│       │   │   └── ScenarioRunwayChart.tsx
│       │   ├── cashflow/
│       │   │   └── SankeyChart.tsx
│       │   ├── leaks/
│       │   │   ├── LeakCard.tsx
│       │   │   └── AlertList.tsx
│       │   └── ask/
│       │       ├── QuestionInput.tsx
│       │       ├── StarterQuestions.tsx
│       │       ├── AnswerCard.tsx
│       │       └── ConversationHistory.tsx
│       ├── lib/
│       │   ├── api.ts            ← all fetch calls to backend
│       │   ├── types.ts          ← all shared TypeScript types
│       │   └── utils.ts          ← formatCurrency, formatMonths, etc.
│       └── hooks/
│           ├── useMetrics.ts
│           ├── useSandbox.ts
│           └── useDataStatus.ts
│
├── backend/
│   ├── requirements.txt
│   ├── .env.example             ← copy to .env, add OPENAI_API_KEY
│   ├── main.py                  ← FastAPI app entry point
│   ├── data/
│   │   ├── transactions.json    ← loaded transaction data (gitignored)
│   │   ├── payroll.json         ← loaded payroll data (gitignored)
│   │   ├── config.json          ← company config (gitignored)
│   │   └── demo/
│   │       ├── demo_saas_startup.csv
│   │       └── demo_ecommerce.csv
│   ├── routers/
│   │   ├── upload.py            ← POST /api/upload, GET /api/data/status
│   │   ├── metrics.py           ← GET /api/metrics/summary, /breakdown, /runway
│   │   ├── sandbox.py           ← POST /api/sandbox/simulate
│   │   ├── llm.py               ← POST /api/llm/ask
│   │   └── config.py            ← GET/POST /api/config
│   ├── models/
│   │   ├── transaction.py       ← Pydantic models
│   │   ├── payroll.py
│   │   ├── revenue.py
│   │   ├── metrics.py
│   │   └── sandbox.py
│   ├── services/
│   │   ├── csv_parser.py        ← CSV → canonical models
│   │   ├── metrics_engine.py    ← all metric calculations
│   │   ├── leak_finder.py       ← heuristic leak detection
│   │   ├── scenario_engine.py   ← sandbox simulation
│   │   └── llm_service.py       ← OpenAI call + prompt assembly
│   └── utils/
│       ├── data_store.py        ← read/write JSON files
│       └── date_utils.py        ← month helpers
```

---

## 3. Locked API Contract

All endpoints are prefixed `/api`. Backend runs on `http://localhost:8000`. Frontend calls backend via `NEXT_PUBLIC_API_URL` env var (default: `http://localhost:8000`).

### CORS
Backend must allow `http://localhost:3000` in CORS origins.

### Endpoints Summary

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/upload` | Upload CSV |
| GET | `/api/data/status` | Data load status |
| POST | `/api/data/reset` | Clear all data |
| GET | `/api/metrics/summary` | Full metrics payload |
| GET | `/api/metrics/breakdown` | Expense breakdown only |
| GET | `/api/metrics/runway` | Runway projection only |
| POST | `/api/sandbox/simulate` | Run scenario simulation |
| POST | `/api/llm/ask` | Ask LLM a question |
| GET | `/api/config` | Get company config |
| POST | `/api/config` | Update company config |

### Frontend API Client (`frontend/src/lib/api.ts`)

All backend calls must go through this file. No direct `fetch` calls in components.

```typescript
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

export async function getMetricsSummary(months = 6): Promise<MetricsSummary> {
  const res = await fetch(`${BASE_URL}/api/metrics/summary?months=${months}`);
  if (!res.ok) throw new Error('Failed to fetch metrics');
  return res.json();
}

export async function uploadCSV(file: File, template: string, columnMap?: Record<string, string>) {
  const form = new FormData();
  form.append('file', file);
  form.append('template', template);
  if (columnMap) form.append('column_map', JSON.stringify(columnMap));
  const res = await fetch(`${BASE_URL}/api/upload`, { method: 'POST', body: form });
  if (!res.ok) throw new Error('Upload failed');
  return res.json();
}

export async function simulateScenario(params: ScenarioParams): Promise<ScenarioResult> {
  const res = await fetch(`${BASE_URL}/api/sandbox/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('Simulation failed');
  return res.json();
}

export async function askLLM(question: string): Promise<LLMResponse> {
  const res = await fetch(`${BASE_URL}/api/llm/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) throw new Error('LLM request failed');
  return res.json();
}
```

---

## 4. Locked JSON Schemas (TypeScript)

Place all types in `frontend/src/lib/types.ts`. Do not duplicate type definitions.

```typescript
// types.ts

export type TransactionType = 'expense' | 'revenue' | 'transfer' | 'payroll';
export type TransactionCategory =
  | 'payroll' | 'infrastructure' | 'saas_tools' | 'marketing'
  | 'office' | 'legal' | 'revenue' | 'investment' | 'other';
export type TransactionSource = 'bank' | 'stripe' | 'payroll' | 'manual';

export interface Transaction {
  id: string;
  date: string;           // ISO 8601: "2025-01-15"
  amount: number;         // negative = outflow, positive = inflow
  description: string;
  category: TransactionCategory;
  vendor: string;
  type: TransactionType;
  source: TransactionSource;
}

export interface PayrollEntry {
  id: string;
  employee_id: string;
  role: string;
  department: string;
  annual_salary: number;
  start_date: string;
  end_date: string | null;
  pay_frequency: 'weekly' | 'biweekly' | 'monthly' | 'semimonthly';
  is_active: boolean;
}

export interface RevenueRecord {
  id: string;
  date: string;
  amount: number;
  source: string;
  type: 'mrr' | 'one_time' | 'grant' | 'investment';
  description: string;
}

export interface CashBalanceSnapshot {
  id: string;
  date: string;
  balance: number;
  account: string;
  source: string;
}

export interface CompanyConfig {
  company_name: string;
  founded_date: string;
  current_cash: number;
  monthly_revenue: number;
  growth_assumption_pct: number;
  headcount: number;
  fiscal_year_start_month: number;
}

export interface Alert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

export interface LeakFinding {
  type: 'recurring_subscription' | 'high_frequency' | 'spike' | 'uncategorized_spend';
  vendor: string;
  monthly_cost?: number;
  latest_amount?: number;
  historical_avg?: number;
  count?: number;
  month?: string;
  flag: string;
}

export interface BurnByMonth {
  month: string;          // "2024-08"
  gross_burn: number;
  revenue: number;
  net_burn: number;
}

export interface RevenueByMonth {
  month: string;
  amount: number;
  type: string;
}

export interface RunwayPoint {
  month: string;
  cash: number;
  projected: boolean;
}

export interface ExpenseBreakdown {
  payroll: number;
  infrastructure: number;
  saas_tools: number;
  marketing: number;
  office: number;
  legal: number;
  other: number;
}

export interface SankeyNode {
  id: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface MetricsSummary {
  company_name: string;
  as_of_date: string;
  current_cash: number;
  runway_months: number;
  confidence_score: number;
  avg_monthly_burn: number;
  gross_monthly_burn: number;
  avg_monthly_revenue: number;
  mom_revenue_growth_pct: number;
  burn_by_month: BurnByMonth[];
  expense_breakdown: ExpenseBreakdown;
  revenue_by_month: RevenueByMonth[];
  runway_projection: RunwayPoint[];
  sankey: SankeyData;
  alerts: Alert[];
  leaks: LeakFinding[];
}

export interface ScenarioParams {
  cut_infra_pct: number;
  cut_saas_pct: number;
  price_increase_pct: number;
  revenue_drop_pct: number;
  add_hires: Array<{ role: string; annual_salary: number }>;
  reduce_headcount_n: number;
}

export interface ScenarioResult {
  scenario: true;
  runway_months: number;
  runway_delta: number;
  avg_burn: number;
  burn_delta: number;
  confidence_score: number;
  runway_projection: RunwayPoint[];
}

export interface LLMResponse {
  answer: string;
  model: string;
  tokens_used: number;
  metrics_snapshot: Partial<MetricsSummary>;
}

export interface UploadResult {
  status: 'success' | 'error';
  rows_imported: number;
  date_range: { start: string; end: string };
  warnings: string[];
  preview: Transaction[];
}

export interface DataStatus {
  has_transactions: boolean;
  has_payroll: boolean;
  has_revenue: boolean;
  transaction_count: number;
  date_range: { start: string; end: string } | null;
  last_updated: string | null;
}
```

---

## 5. Implementation Rules

### 5.1 General

- **No auth.** No login, no sessions, no JWT. This is a demo tool.
- **No database.** All data lives in JSON files under `/backend/data/`. Use `data_store.py` for all reads/writes.
- **No environment-specific code branches** (no `if NODE_ENV === 'production'`).
- **TypeScript strict mode** is ON. No `any` types except where unavoidable (mark with `// eslint-disable-next-line`).
- **All monetary values are stored as numbers (float), displayed with `formatCurrency()` helper.**
- **All dates are ISO 8601 strings** (`"2025-01-15"`). Never use `Date` objects in JSON.

### 5.2 Backend Rules

- Every router file must have a module-level docstring explaining what it handles.
- All Pydantic models live in `/backend/models/`. Never define models inline in routers.
- The metrics engine (`metrics_engine.py`) must be a pure function: `compute_metrics(transactions, payroll, config) -> MetricsSummary`. No side effects.
- Data store reads: always return empty list/dict if file doesn't exist (never raise FileNotFoundError to the router).
- On startup, if `/backend/data/transactions.json` doesn't exist, auto-load the demo dataset `demo_saas_startup.csv`.

```python
# main.py startup hook
@app.on_event("startup")
async def load_demo_data():
    if not Path("data/transactions.json").exists():
        from services.csv_parser import parse_csv
        from utils.data_store import write_transactions
        txns = parse_csv("data/demo/demo_saas_startup.csv", template="bank")
        write_transactions(txns)
```

- All endpoints return JSON. Never return plain text or HTML.
- HTTP status codes: 200 success, 422 validation error (Pydantic handles), 500 internal (add try/except in routers).

### 5.3 Frontend Rules

- All pages are React Server Components by default. Add `"use client"` only when needed (event handlers, hooks, charts).
- Charts require `"use client"` — Recharts and nivo are client-only.
- Use `SWR` for data fetching in client components. Key: `'/api/metrics/summary'`.
- Never call the backend directly from a page — always use `lib/api.ts`.
- Loading states: every chart must show a skeleton/spinner while data loads.
- Error states: every chart must show an error message if fetch fails.
- Use Tailwind utility classes only. No inline styles except for dynamic values (e.g., chart colors).
- Color palette (use consistently):
  - Burn / expense: `#ef4444` (red-500)
  - Revenue / positive: `#22c55e` (green-500)
  - Projected / dashed: `#94a3b8` (slate-400)
  - Primary accent: `#6366f1` (indigo-500)
  - Background: `#0f172a` (slate-900) — dark theme
  - Card background: `#1e293b` (slate-800)
  - Text primary: `#f1f5f9` (slate-100)
  - Text secondary: `#94a3b8` (slate-400)

### 5.4 CSV Parsing Rules

Templates define the column mapping from known export formats to canonical fields:

```python
TEMPLATES = {
    "stripe": {
        "date": "Created (UTC)",
        "amount": "Amount",
        "description": "Description",
        "vendor": "Description",
        "type": lambda row: "revenue" if float(row["Amount"]) > 0 else "expense",
        "category": lambda row: "revenue" if float(row["Amount"]) > 0 else "other",
    },
    "bank": {
        "date": "Date",
        "amount": "Amount",
        "description": "Description",
        "vendor": "Description",
        "type": lambda row: "revenue" if float(row["Amount"]) > 0 else "expense",
        "category": "Category",  # if bank export has categories
    },
    "payroll": {
        "employee_id": "Employee ID",
        "role": "Job Title",
        "department": "Department",
        "annual_salary": "Annual Salary",
        "start_date": "Start Date",
        "pay_frequency": "Pay Frequency",
    },
    "generic": {}  # user must map all columns manually
}
```

- Unknown categories → map to `"other"`
- Amounts: strip `$`, `,`, `(`, `)`. Parentheses = negative.
- Dates: try `%Y-%m-%d`, `%m/%d/%Y`, `%m/%d/%y`, `%d/%m/%Y` in order.
- Skip rows where `date` or `amount` is missing/unparseable (add to warnings).

---

## 6. LLM Guardrails

### 6.1 What the LLM Receives

The LLM **only** receives the metrics summary payload. See `HACKATHON_SPEC.md` Section 6.2 for the exact shape. The payload must be serialized to JSON and injected into the system prompt.

### 6.2 What the LLM Must NOT Receive

- Raw transaction records
- Employee names or salaries
- Any PII

### 6.3 System Prompt (exact — do not modify)

```
You are a financial advisor for an early-stage startup. You have access to the company's financial metrics summary below.

RULES:
1. Only answer questions using the data provided. Do not hallucinate numbers.
2. Always cite specific numbers from the data in your answer (e.g., "your current burn is $88,000/month").
3. If asked about a scenario not covered by the data, say so clearly.
4. Keep answers concise: 3-5 sentences max unless a breakdown is explicitly requested.
5. Do not give legal or tax advice.
6. If the question requires raw transaction detail you don't have, say: "I don't have transaction-level detail, but based on the summary..."
7. Format currency as "$X,XXX" (no cents unless relevant).

FINANCIAL SUMMARY:
{metrics_summary_json}
```

### 6.4 Fallback (no API key)

If `OPENAI_API_KEY` is not set, return:

```json
{
  "answer": "AI Q&A is not configured. Add your OPENAI_API_KEY to .env to enable this feature. Based on the metrics, your runway is {runway_months} months at a burn rate of ${avg_burn}/month.",
  "model": "fallback",
  "tokens_used": 0,
  "metrics_snapshot": {}
}
```

Fill in `runway_months` and `avg_burn` from the computed metrics.

---

## 7. Step-by-Step Build Order with Checklists

Follow this order exactly. Do not skip ahead. Each phase has a verification step — do not proceed until it passes.

---

### PHASE 1: Foundation (Hours 0–3)

#### 1.1 Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install fastapi uvicorn pandas pydantic python-multipart openai python-dotenv
pip freeze > requirements.txt
```

**Create `main.py`:**
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import upload, metrics, sandbox, llm, config

app = FastAPI(title="Hacklytics Finance API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(metrics.router, prefix="/api")
app.include_router(sandbox.router, prefix="/api")
app.include_router(llm.router, prefix="/api")
app.include_router(config.router, prefix="/api")
```

- [ ] `uvicorn main:app --reload` starts without errors
- [ ] `GET http://localhost:8000/docs` shows Swagger UI

#### 1.2 Demo Data
- [ ] Create `/backend/data/demo/demo_saas_startup.csv` (see Section 11 of HACKATHON_SPEC.md for content)
- [ ] Create `/backend/data/demo/demo_ecommerce.csv`
- [ ] Add `/backend/data/*.json` to `.gitignore`

#### 1.3 Data Models (Pydantic)
- [ ] `models/transaction.py` — `Transaction`, `TransactionCreate`
- [ ] `models/payroll.py` — `PayrollEntry`
- [ ] `models/metrics.py` — `MetricsSummary`, `Alert`, `LeakFinding`
- [ ] `models/sandbox.py` — `ScenarioParams`, `ScenarioResult`

#### 1.4 Data Store
- [ ] `utils/data_store.py` — `read_transactions()`, `write_transactions()`, `read_payroll()`, `write_payroll()`, `read_config()`, `write_config()`
- [ ] All read functions return `[]` or `{}` if file missing

#### 1.5 CSV Parser
- [ ] `services/csv_parser.py` — `parse_csv(filepath, template, column_map) -> list[Transaction]`
- [ ] Handles all 4 templates
- [ ] Date parsing tries 4 formats
- [ ] Returns `(transactions, warnings)` tuple

#### 1.6 Metrics Engine
- [ ] `services/metrics_engine.py` — `compute_metrics(transactions, payroll, config) -> dict`
- [ ] Computes: burn_by_month, avg_burn, runway_months, confidence_score, revenue_by_month, expense_breakdown, runway_projection, sankey, alerts

#### 1.7 Upload Router
- [ ] `routers/upload.py` — `POST /api/upload`, `GET /api/data/status`, `POST /api/data/reset`

#### 1.8 Metrics Router
- [ ] `routers/metrics.py` — `GET /api/metrics/summary`

**PHASE 1 VERIFICATION:**
```bash
# Load demo data and check metrics
curl -X POST http://localhost:8000/api/upload \
  -F "file=@data/demo/demo_saas_startup.csv" \
  -F "template=bank"

curl http://localhost:8000/api/metrics/summary | python -m json.tool
```
- [ ] Response contains `runway_months` > 0
- [ ] Response contains `burn_by_month` array with >= 3 entries
- [ ] Response contains `alerts` array

---

### PHASE 2: Dashboard (Hours 3–7)

#### 2.1 Frontend Setup
```bash
cd frontend
npx create-next-app@14 . --typescript --tailwind --app --no-src-dir
# Then move files to src/ structure manually
npm install recharts @nivo/sankey swr
```

- [ ] `npm run dev` starts on `http://localhost:3000`
- [ ] Tailwind is working (add a test class)

#### 2.2 Types + API Client
- [ ] `src/lib/types.ts` — all types from Section 4 of this file
- [ ] `src/lib/api.ts` — all API functions
- [ ] `src/lib/utils.ts` — `formatCurrency(n)`, `formatMonths(n)`, `formatPct(n)`

```typescript
// utils.ts
export const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export const formatMonths = (n: number) =>
  n >= 9999 ? 'Profitable' : `${n.toFixed(1)} mo`;

export const formatPct = (n: number) =>
  `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
```

#### 2.3 Layout
- [ ] `src/components/layout/AppShell.tsx`
- [ ] `src/components/layout/Sidebar.tsx` — links to all 6 pages
- [ ] `src/app/layout.tsx` — wraps with `AppShell`

#### 2.4 Hooks
- [ ] `src/hooks/useMetrics.ts`:
```typescript
import useSWR from 'swr';
import { getMetricsSummary } from '@/lib/api';

export function useMetrics(months = 6) {
  const { data, error, isLoading } = useSWR(
    `/api/metrics/summary?months=${months}`,
    () => getMetricsSummary(months)
  );
  return { metrics: data, error, isLoading };
}
```

#### 2.5 KPI Cards
- [ ] `RunwayCard` — shows `runway_months` + confidence badge (color: green >12, yellow 6-12, red <6)
- [ ] `BurnRateCard` — shows `avg_monthly_burn` in red
- [ ] `RevenueCard` — shows `avg_monthly_revenue` + `mom_revenue_growth_pct`
- [ ] `CashBalanceCard` — shows `current_cash`

#### 2.6 Charts
- [ ] `RunwayTimelineChart` — AreaChart, dual series (historical solid, projected dashed)
- [ ] `BurnRateChart` — BarChart grouped (gross_burn red, revenue green) + net_burn line
- [ ] `RevenueTrendChart` — LineChart with dots
- [ ] `ExpenseBreakdownChart` — PieChart donut with legend

#### 2.7 Alerts
- [ ] `AlertsBanner` — renders `alerts` array, critical = red, warning = yellow, info = blue

#### 2.8 Dashboard Page
- [ ] `src/app/page.tsx` — assembles all cards + charts in a grid

**PHASE 2 VERIFICATION:**
- [ ] Open `http://localhost:3000` — dashboard loads without errors
- [ ] All 4 KPI cards show numbers
- [ ] All 4 charts render with data
- [ ] Alert banner shows if alerts present

---

### PHASE 3: Upload Flow (Hours 7–9)

#### 3.1 Components
- [ ] `FileDropzone` — accepts `.csv`, shows file name on drop
- [ ] `TemplateSelector` — 4 buttons: Stripe / Bank / Payroll / Generic
- [ ] `ColumnMapper` — table: left col = CSV headers, right col = dropdown of canonical fields
- [ ] `UploadPreview` — shows first 10 rows as a table
- [ ] `CompanyConfigForm` — inputs for company name, current cash, growth %, headcount

#### 3.2 Upload Page
- [ ] `src/app/upload/page.tsx` — step flow: 1) Drop file → 2) Pick template → 3) Map columns → 4) Preview → 5) Confirm

**PHASE 3 VERIFICATION:**
- [ ] Upload `demo_saas_startup.csv` with "Bank" template
- [ ] Column mapper shows CSV headers
- [ ] Preview shows first 10 rows
- [ ] After confirm, dashboard updates with new data

---

### PHASE 4: Sandbox + Leaks (Hours 9–12)

#### 4.1 Sandbox Backend
- [ ] `services/scenario_engine.py` — applies multipliers to baseline metrics
- [ ] `routers/sandbox.py` — `POST /api/sandbox/simulate`

#### 4.2 Leak Finder Backend
- [ ] `services/leak_finder.py` — implements all 4 heuristic rules from HACKATHON_SPEC.md Section 5.2
- [ ] Leak results included in `GET /api/metrics/summary` response

#### 4.3 Sandbox Frontend
- [ ] `ScenarioPanel` — all sliders + add hire form
- [ ] `ScenarioResultCard` — new runway, delta badge (+X.X mo in green / -X.X mo in red)
- [ ] `ScenarioRunwayChart` — overlaid area charts: baseline (gray) vs scenario (indigo)
- [ ] `src/app/sandbox/page.tsx`

#### 4.4 Leaks Frontend
- [ ] `LeakCard` — vendor name, monthly cost, flag message, type badge
- [ ] `AlertList` — threshold alerts
- [ ] `src/app/leaks/page.tsx`

**PHASE 4 VERIFICATION:**
- [ ] Set "Cut SaaS 50%" slider → runway increases
- [ ] Set "Add hire $160k" → runway decreases
- [ ] Leaks page shows at least 1 finding from demo data

---

### PHASE 5: Cashflow River + LLM (Hours 12–15)

#### 5.1 Sankey Backend
- [ ] Sankey data included in `GET /api/metrics/summary` response (already specced)
- [ ] Verify nodes/links are correct for demo data

#### 5.2 Sankey Frontend
- [ ] `SankeyChart` using `@nivo/sankey`
- [ ] Color nodes by category (use color palette from Section 5.3)
- [ ] `src/app/cashflow/page.tsx`

#### 5.3 LLM Backend
- [ ] `services/llm_service.py` — assembles metrics summary, builds prompt, calls OpenAI
- [ ] `routers/llm.py` — `POST /api/llm/ask`
- [ ] Fallback response if no API key

#### 5.4 Ask AI Frontend
- [ ] `QuestionInput` — text input + send button, Enter key submits
- [ ] `StarterQuestions` — 5 clickable chips that populate the input
- [ ] `AnswerCard` — formatted response, shows model name
- [ ] `ConversationHistory` — scrollable list of Q&A pairs (session state only)
- [ ] `src/app/ask/page.tsx`

**PHASE 5 VERIFICATION:**
- [ ] Sankey renders with correct flow (Revenue → Net Cash → categories)
- [ ] Ask "How long can the company last?" → response cites runway number
- [ ] Ask "What if I hire 2 engineers at $160k?" → response references burn/runway

---

### PHASE 6: Polish + Demo Prep (Hour 15–16)

- [ ] Auto-load demo data on backend startup (see Section 5.2 startup hook)
- [ ] Add skeleton loaders to all charts (`animate-pulse` Tailwind class)
- [ ] Add error boundaries to all chart components
- [ ] Create `public/demo-metrics.json` — static copy of demo metrics payload for offline fallback
- [ ] Test full flow end-to-end: fresh start → upload → dashboard → sandbox → ask AI
- [ ] Fix any console errors or TypeScript errors
- [ ] Verify demo script from HACKATHON_SPEC.md Section 10 works

---

## 8. Environment Setup

### Backend `.env`
```
OPENAI_API_KEY=sk-...
```

### Frontend `.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:8000
OPENAI_API_KEY=sk-...
```

### Start Commands
```bash
# Terminal 1 — Backend
cd backend && source venv/bin/activate && uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend && npm run dev
```

---

## 9. Common Pitfalls (Avoid These)

1. **Recharts + SSR:** All Recharts components need `"use client"`. Wrap in a client component or use `dynamic(() => import(...), { ssr: false })`.

2. **@nivo/sankey + SSR:** Same issue. Use `dynamic` import with `ssr: false`.

3. **CORS errors:** Make sure backend CORS includes `http://localhost:3000` exactly (no trailing slash).

4. **Pydantic v2 breaking changes:** Use `model_validate()` not `parse_obj()`. Use `model_dump()` not `dict()`.

5. **CSV encoding:** Use `pd.read_csv(filepath, encoding='utf-8-sig')` to handle BOM characters in Excel exports.

6. **Amount parsing:** Stripe exports amounts in cents (divide by 100). Bank exports are in dollars. Handle in template config.

7. **Empty data state:** Metrics engine must handle empty transaction list gracefully — return zeros, not exceptions.

8. **SWR caching:** After upload, call `mutate('/api/metrics/summary')` to force re-fetch.

9. **Sankey zero values:** Filter out links with `value === 0` before passing to nivo — it will crash.

10. **TypeScript strict null:** Check for `metrics?.runway_months ?? 0` everywhere, not `metrics.runway_months`.

---

## 10. What NOT to Build (Repeat for Emphasis)

If you find yourself about to implement any of the following, stop immediately:

- User authentication or login
- A database (SQLite, PostgreSQL, etc.)
- Real-time data streaming / WebSockets
- Email or push notifications
- PDF/Excel export
- Mobile layout
- Any machine learning model
- Multi-company support
- Audit logs
- Unit tests (unless time permits after Phase 6)

---

## 11. Demo Data Generation Guide

If the CSV files don't exist yet, generate them with this structure:

### `demo_saas_startup.csv` (bank format)

```
Date,Amount,Description,Category
2024-08-01,-95000,Payroll - August,payroll
2024-08-05,-8200,AWS Cloud Services,infrastructure
2024-08-07,-1200,Datadog Monitoring,infrastructure
2024-08-10,-1200,Datadog Monitoring,infrastructure
2024-08-12,-3400,SaaS Tools Bundle,saas_tools
2024-08-15,-5000,Google Ads,marketing
2024-08-01,38000,Stripe MRR,revenue
2024-09-01,-97000,Payroll - September,payroll
2024-09-05,-8200,AWS Cloud Services,infrastructure
2024-09-07,-1200,Datadog Monitoring,infrastructure
2024-09-12,-3400,SaaS Tools Bundle,saas_tools
2024-09-15,-5500,Google Ads,marketing
2024-09-01,40000,Stripe MRR,revenue
2024-10-01,-97000,Payroll - October,payroll
2024-10-05,-9800,AWS Cloud Services,infrastructure
2024-10-07,-1200,Datadog Monitoring,infrastructure
2024-10-12,-3400,SaaS Tools Bundle,saas_tools
2024-10-15,-6000,Google Ads,marketing
2024-10-01,42000,Stripe MRR,revenue
2024-11-01,-97000,Payroll - November,payroll
2024-11-05,-9800,AWS Cloud Services,infrastructure
2024-11-07,-1200,Datadog Monitoring,infrastructure
2024-11-12,-3400,SaaS Tools Bundle,saas_tools
2024-11-15,-6500,Google Ads,marketing
2024-11-01,43500,Stripe MRR,revenue
2024-12-01,-97000,Payroll - December,payroll
2024-12-05,-9800,AWS Cloud Services,infrastructure
2024-12-07,-2400,Datadog Monitoring,infrastructure
2024-12-12,-3400,SaaS Tools Bundle,saas_tools
2024-12-15,-7000,Google Ads,marketing
2024-12-01,44000,Stripe MRR,revenue
2025-01-01,-97000,Payroll - January,payroll
2025-01-05,-9800,AWS Cloud Services,infrastructure
2025-01-07,-1200,Datadog Monitoring,infrastructure
2025-01-12,-3400,SaaS Tools Bundle,saas_tools
2025-01-15,-7500,Google Ads,marketing
2025-01-01,45000,Stripe MRR,revenue
```

**Company config for this dataset:**
- `current_cash`: 1,250,000
- `headcount`: 12
- `growth_assumption_pct`: 5.0

**Expected outputs:**
- `avg_monthly_burn` ≈ $88,000
- `runway_months` ≈ 14.2
- Leak detected: Datadog (Dec spike: $2,400 vs $1,200 avg)

### `demo_ecommerce.csv` (bank format)

Similar structure but with:
- Declining revenue (starts $80k, drops to $55k over 6 months)
- Accelerating burn (starts $70k, rises to $95k)
- `current_cash`: 450,000
- Expected runway: ~5.5 months (triggers VERY_LOW_RUNWAY alert)
