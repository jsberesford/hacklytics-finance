# Hacklytics Finance — Final Locked Hackathon Spec

> Version: 1.0 | Locked for 16-hour build | Last updated: 2026-02-21

---

## 1. Locked MVP Scope

### IN SCOPE

| Area | Feature |
|------|---------|
| Ingestion | CSV upload with column mapper UI |
| Ingestion | Pre-built templates: Stripe export, bank statement, Gusto/ADP payroll |
| Modeling | Cash burn rate (monthly, weekly) |
| Modeling | Runway calculation (months remaining) with confidence score |
| Modeling | Revenue trend (MoM growth %) |
| Modeling | Expense breakdown by category |
| Dashboard | Runway timeline chart (area/line) |
| Dashboard | Burn rate chart (bar) |
| Dashboard | Revenue trend chart (line) |
| Dashboard | Expense breakdown (donut/pie) |
| Dashboard | Cashflow River (Sankey diagram) |
| Alerts | Silent Leak Finder (heuristic) |
| Alerts | Configurable threshold alerts (burn > X, runway < Y months) |
| Sandbox | Scenario toggles: cut subscriptions, price increase, revenue drop, add hires |
| Sandbox | Live runway re-calculation on toggle |
| LLM Q&A | Natural language Q&A over summarized metrics payload |
| Demo | 2 sample datasets in `/backend/data/demo` |

### EXPLICIT CUT LIST (do not build)

- User authentication / accounts
- Database (use local JSON files)
- Real-time bank API integrations (Plaid, etc.)
- Multi-company / multi-tenant
- Historical audit log
- Export to PDF / Excel
- Email / Slack alerts
- Mobile-responsive layout (desktop-first only)
- ML models of any kind
- Forecasting beyond linear extrapolation

---

## 2. Canonical Data Model

All data is stored as JSON files in `/backend/data/`. The upload pipeline parses CSV → validates → writes these schemas.

### 2.1 Transaction

```json
{
  "id": "txn_001",
  "date": "2025-01-15",
  "amount": -4200.00,
  "description": "AWS Cloud Services",
  "category": "infrastructure",
  "vendor": "Amazon Web Services",
  "type": "expense",
  "source": "bank"
}
```

**Field rules:**
- `amount`: negative = outflow (expense), positive = inflow (revenue/deposit)
- `category`: one of `["payroll", "infrastructure", "saas_tools", "marketing", "office", "legal", "revenue", "investment", "other"]`
- `type`: one of `["expense", "revenue", "transfer", "payroll"]`
- `source`: one of `["bank", "stripe", "payroll", "manual"]`

### 2.2 Payroll Entry

```json
{
  "id": "pay_001",
  "employee_id": "emp_001",
  "role": "Senior Engineer",
  "department": "Engineering",
  "annual_salary": 180000,
  "start_date": "2024-03-01",
  "end_date": null,
  "pay_frequency": "biweekly",
  "is_active": true
}
```

**Derived monthly cost:** `annual_salary / 12` (employer burden not modeled for hackathon)

### 2.3 Revenue Record

```json
{
  "id": "rev_001",
  "date": "2025-01-01",
  "amount": 45000.00,
  "source": "stripe",
  "type": "mrr",
  "description": "Monthly recurring revenue"
}
```

**`type`**: one of `["mrr", "one_time", "grant", "investment"]`

### 2.4 Cash Balance Snapshot

```json
{
  "id": "bal_001",
  "date": "2025-01-31",
  "balance": 1250000.00,
  "account": "primary_checking",
  "source": "bank"
}
```

The most recent balance snapshot is used as the starting point for runway calculation.

### 2.5 Company Config

```json
{
  "company_name": "Acme Corp",
  "founded_date": "2023-06-01",
  "current_cash": 1250000.00,
  "monthly_revenue": 45000.00,
  "growth_assumption_pct": 5.0,
  "headcount": 12,
  "fiscal_year_start_month": 1
}
```

---

## 3. Metrics Engine Definitions

All metrics are computed server-side in `/backend/metrics/engine.py`. No metric logic in the frontend.

### 3.1 Monthly Burn Rate

```
burn_rate_month = sum(expenses for month M) - sum(revenue for month M)
```

- Compute for each of the last N months (default: 6)
- **Net burn** = expenses - revenue (positive = burning cash)
- **Gross burn** = total expenses only

### 3.2 Average Burn Rate

```
avg_burn = mean(burn_rate_month) over last 3 months
```

Used as the baseline for runway calculation.

### 3.3 Runway

```
runway_months = current_cash / avg_burn
```

- `current_cash` = latest balance snapshot OR `company_config.current_cash`
- If `avg_burn <= 0` (profitable), runway = `"profitable"` (return 9999)
- **Confidence score** (heuristic, 0–100):
  - Start at 100
  - Subtract 10 if burn variance (stddev/mean) > 0.3 (volatile burn)
  - Subtract 15 if fewer than 3 months of data
  - Subtract 10 if no revenue data present
  - Subtract 5 if latest month burn > avg_burn * 1.5 (accelerating)
  - Subtract 10 if cash balance is manually entered (not from bank CSV)
  - Floor at 10

### 3.4 Revenue Trend

```
mom_growth_pct = (revenue_this_month - revenue_last_month) / revenue_last_month * 100
```

- Compute for each month in dataset
- 3-month rolling average growth rate for forecast line

### 3.5 Expense Breakdown

Group transactions by `category`, sum absolute amounts per month:

```
breakdown = {
  "payroll": 95000,
  "infrastructure": 8200,
  "saas_tools": 3400,
  "marketing": 5000,
  "other": 1200
}
```

### 3.6 Runway Timeline (Projection)

Generate month-by-month projection array for the chart:

```python
def project_runway(current_cash, avg_burn, avg_revenue, growth_rate, months=24):
    projection = []
    cash = current_cash
    revenue = avg_revenue
    for m in range(months):
        net_burn = avg_burn - revenue  # avg_burn is gross burn
        cash -= net_burn
        revenue *= (1 + growth_rate / 100)
        projection.append({
            "month": offset_month(today, m),
            "cash": max(cash, 0),
            "projected": True
        })
        if cash <= 0:
            break
    return projection
```

### 3.7 Cashflow River (Sankey) Data

Aggregate by category for the selected period:

```json
{
  "nodes": ["Revenue", "Payroll", "Infrastructure", "SaaS Tools", "Marketing", "Net Cash"],
  "links": [
    {"source": "Revenue", "target": "Net Cash", "value": 45000},
    {"source": "Net Cash", "target": "Payroll", "value": 95000},
    {"source": "Net Cash", "target": "Infrastructure", "value": 8200}
  ]
}
```

---

## 4. Scenario Sandbox Spec

The sandbox applies **multipliers/deltas** to the baseline metrics engine. No data mutation — all sandbox state is ephemeral (React state only).

### 4.1 Scenario Toggles

| Toggle | Parameter | Effect on Metrics |
|--------|-----------|-------------------|
| Cut infrastructure subscriptions | `cut_infra_pct` (0–100%) | Reduce `infrastructure` category spend by X% |
| Cut SaaS tools | `cut_saas_pct` (0–100%) | Reduce `saas_tools` category spend by X% |
| Price increase | `price_increase_pct` (-50 to +200%) | Multiply monthly revenue by `(1 + pct/100)` |
| Revenue drop | `revenue_drop_pct` (0–100%) | Multiply monthly revenue by `(1 - pct/100)` |
| Add hires | `add_hires: [{role, annual_salary}]` | Add `annual_salary/12` per hire to monthly burn |
| Reduce headcount | `reduce_headcount_n` (integer) | Remove N lowest-salary employees from payroll sum |

### 4.2 Sandbox API

`POST /api/sandbox/simulate`

**Request:**
```json
{
  "cut_infra_pct": 50,
  "cut_saas_pct": 30,
  "price_increase_pct": 10,
  "revenue_drop_pct": 0,
  "add_hires": [
    {"role": "Engineer", "annual_salary": 160000}
  ],
  "reduce_headcount_n": 0
}
```

**Response:** Same shape as `GET /api/metrics/summary` but with `"scenario": true` flag and `"delta"` fields showing change vs baseline.

```json
{
  "scenario": true,
  "runway_months": 18.4,
  "runway_delta": +3.2,
  "avg_burn": 58200,
  "burn_delta": -6800,
  "confidence_score": 72
}
```

---

## 5. Alert Rules + Silent Leak Finder

### 5.1 Threshold Alerts

Evaluated on every metrics computation. Stored in `alerts` array in the metrics response.

| Alert ID | Condition | Severity | Message |
|----------|-----------|----------|---------|
| `LOW_RUNWAY` | `runway_months < 6` | critical | "Runway below 6 months" |
| `VERY_LOW_RUNWAY` | `runway_months < 3` | critical | "CRITICAL: Less than 3 months runway" |
| `BURN_ACCELERATING` | `latest_burn > avg_burn * 1.3` | warning | "Burn rate accelerating — up {pct}% vs 3-month avg" |
| `REVENUE_DECLINING` | `mom_growth_pct < -10` | warning | "Revenue declined {pct}% MoM" |
| `HIGH_PAYROLL_RATIO` | `payroll / total_expenses > 0.75` | info | "Payroll is {pct}% of total expenses" |
| `NO_REVENUE` | `total_revenue == 0` | warning | "No revenue data detected" |

### 5.2 Silent Leak Finder (Heuristic)

No ML. Pure rule-based detection over the transactions list.

**Algorithm:**

```python
def find_leaks(transactions):
    leaks = []

    # Rule 1: Repeated vendor charges (same vendor, similar amount, recurring)
    vendor_groups = group_by(transactions, key="vendor")
    for vendor, txns in vendor_groups.items():
        if len(txns) >= 2:
            amounts = [abs(t.amount) for t in txns]
            avg_amount = mean(amounts)
            stddev = stdev(amounts) if len(amounts) > 1 else 0
            cv = stddev / avg_amount if avg_amount > 0 else 0
            if cv < 0.15:  # consistent amount = likely subscription
                leaks.append({
                    "type": "recurring_subscription",
                    "vendor": vendor,
                    "monthly_cost": avg_amount,
                    "occurrences": len(txns),
                    "flag": "Review if still needed"
                })

    # Rule 2: High-frequency small charges (> 5 charges/month from same vendor)
    for vendor, txns in vendor_groups.items():
        monthly_counts = count_by_month(txns)
        for month, count in monthly_counts.items():
            if count > 5:
                leaks.append({
                    "type": "high_frequency",
                    "vendor": vendor,
                    "month": month,
                    "count": count,
                    "flag": "Unusually high transaction frequency"
                })

    # Rule 3: Charges > 2x the vendor's own historical average
    for vendor, txns in vendor_groups.items():
        if len(txns) >= 3:
            amounts = [abs(t.amount) for t in txns]
            avg = mean(amounts[:-1])  # historical avg excluding latest
            latest = amounts[-1]
            if latest > avg * 2:
                leaks.append({
                    "type": "spike",
                    "vendor": vendor,
                    "latest_amount": latest,
                    "historical_avg": avg,
                    "flag": f"Latest charge is {latest/avg:.1f}x historical average"
                })

    # Rule 4: "Other" / uncategorized spend > 15% of total
    uncategorized = [t for t in transactions if t.category == "other"]
    total = sum(abs(t.amount) for t in transactions if t.amount < 0)
    if total > 0 and sum(abs(t.amount) for t in uncategorized) / total > 0.15:
        leaks.append({
            "type": "uncategorized_spend",
            "vendor": "Multiple",
            "flag": "Over 15% of spend is uncategorized — review for hidden costs"
        })

    return leaks
```

---

## 6. LLM Q&A Spec

### 6.1 Architecture Rule

**The LLM must NEVER receive raw transaction data.** It receives only a structured metrics summary payload (< 500 tokens). This is both a cost and a privacy guardrail.

### 6.2 Metrics Summary Payload (sent to LLM)

```json
{
  "company_name": "Acme Corp",
  "as_of_date": "2025-01-31",
  "current_cash": 1250000,
  "runway_months": 14.2,
  "confidence_score": 78,
  "avg_monthly_burn": 88000,
  "avg_monthly_revenue": 45000,
  "mom_revenue_growth_pct": 4.2,
  "top_expense_categories": [
    {"category": "payroll", "monthly_avg": 65000, "pct_of_total": 73.9},
    {"category": "infrastructure", "monthly_avg": 8200, "pct_of_total": 9.3},
    {"category": "saas_tools", "monthly_avg": 3400, "pct_of_total": 3.9}
  ],
  "alerts": ["BURN_ACCELERATING", "HIGH_PAYROLL_RATIO"],
  "leaks": [
    {"vendor": "Datadog", "monthly_cost": 1200, "flag": "Review if still needed"}
  ],
  "headcount": 12,
  "monthly_payroll": 65000
}
```

### 6.3 System Prompt

```
You are a financial advisor for an early-stage startup. You have access to the company's financial metrics summary below. 

RULES:
1. Only answer questions using the data provided. Do not hallucinate numbers.
2. Always cite specific numbers from the data in your answer.
3. If asked about a scenario not covered by the data, say so clearly.
4. Keep answers concise (3-5 sentences max unless a breakdown is requested).
5. Do not give legal or tax advice.
6. If the question requires raw transaction detail you don't have, say: "I don't have transaction-level detail, but based on the summary..."

FINANCIAL SUMMARY:
{metrics_summary_json}
```

### 6.4 Suggested Starter Questions (shown in UI)

- "How long can the company last at current burn?"
- "What changes would extend runway by 3 months?"
- "If revenue drops by 20%, what happens to runway?"
- "If I hire 2 engineers at $160k each, how does that affect runway?"
- "What are my biggest cost reduction opportunities?"

### 6.5 LLM Provider

- Primary: OpenAI `gpt-4o-mini` (cheap, fast, sufficient)
- Fallback: If no API key, return a canned response explaining setup
- API key stored in `.env.local` (frontend) or `.env` (backend) — never committed

---

## 7. API Spec

Base URL: `http://localhost:8000`

### 7.1 Upload & Ingestion

#### `POST /api/upload`
Upload a CSV file for processing.

**Request:** `multipart/form-data`
- `file`: CSV file
- `template`: `"bank" | "stripe" | "payroll" | "generic"`
- `column_map` (optional): JSON string mapping CSV columns to canonical fields

**Response:**
```json
{
  "status": "success",
  "rows_imported": 342,
  "date_range": {"start": "2024-07-01", "end": "2025-01-31"},
  "warnings": ["12 rows skipped: missing date"],
  "preview": [/* first 5 parsed transactions */]
}
```

#### `GET /api/data/status`
Returns what data is currently loaded.

**Response:**
```json
{
  "has_transactions": true,
  "has_payroll": true,
  "has_revenue": false,
  "transaction_count": 342,
  "date_range": {"start": "2024-07-01", "end": "2025-01-31"},
  "last_updated": "2025-01-31T10:22:00Z"
}
```

#### `POST /api/data/reset`
Clears all loaded data (resets to empty state).

### 7.2 Metrics

#### `GET /api/metrics/summary`
Returns the full metrics payload.

**Query params:**
- `months` (int, default 6): lookback window

**Response:**
```json
{
  "company_name": "Acme Corp",
  "as_of_date": "2025-01-31",
  "current_cash": 1250000,
  "runway_months": 14.2,
  "confidence_score": 78,
  "avg_monthly_burn": 88000,
  "gross_monthly_burn": 133000,
  "avg_monthly_revenue": 45000,
  "mom_revenue_growth_pct": 4.2,
  "burn_by_month": [
    {"month": "2024-08", "gross_burn": 130000, "revenue": 38000, "net_burn": 92000}
  ],
  "expense_breakdown": {
    "payroll": 65000,
    "infrastructure": 8200,
    "saas_tools": 3400,
    "marketing": 5000,
    "other": 1200
  },
  "revenue_by_month": [
    {"month": "2024-08", "amount": 38000, "type": "mrr"}
  ],
  "runway_projection": [
    {"month": "2025-02", "cash": 1162000, "projected": true}
  ],
  "sankey": {
    "nodes": ["Revenue", "Payroll", "Infrastructure", "SaaS Tools", "Net Cash"],
    "links": [/* ... */]
  },
  "alerts": [
    {"id": "BURN_ACCELERATING", "severity": "warning", "message": "Burn rate up 32% vs 3-month avg"}
  ],
  "leaks": [
    {"type": "recurring_subscription", "vendor": "Datadog", "monthly_cost": 1200, "flag": "Review if still needed"}
  ]
}
```

#### `GET /api/metrics/breakdown`
Returns expense breakdown only (for donut chart).

#### `GET /api/metrics/runway`
Returns runway projection array only.

### 7.3 Scenario Sandbox

#### `POST /api/sandbox/simulate`

**Request:**
```json
{
  "cut_infra_pct": 50,
  "cut_saas_pct": 30,
  "price_increase_pct": 10,
  "revenue_drop_pct": 0,
  "add_hires": [{"role": "Engineer", "annual_salary": 160000}],
  "reduce_headcount_n": 0
}
```

**Response:**
```json
{
  "scenario": true,
  "runway_months": 18.4,
  "runway_delta": 4.2,
  "avg_burn": 58200,
  "burn_delta": -6800,
  "confidence_score": 72,
  "runway_projection": [/* projected months */]
}
```

### 7.4 LLM Q&A

#### `POST /api/llm/ask`

**Request:**
```json
{
  "question": "What changes would extend runway by 3 months?"
}
```

**Response:**
```json
{
  "answer": "Based on your current avg burn of $88k/month...",
  "model": "gpt-4o-mini",
  "tokens_used": 312,
  "metrics_snapshot": {/* the summary payload used */}
}
```

### 7.5 Config

#### `GET /api/config`
Returns current company config.

#### `POST /api/config`
Updates company config (cash on hand, growth assumption, etc.).

**Request:** Company config JSON object (see section 2.5).

---

## 8. Frontend Pages & Components

### 8.1 Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Dashboard | Main metrics overview |
| `/upload` | Upload & Setup | CSV upload + column mapper |
| `/sandbox` | Scenario Sandbox | Toggle scenarios, see runway impact |
| `/cashflow` | Cashflow River | Sankey diagram full view |
| `/leaks` | Silent Leaks | Leak finder results + alerts |
| `/ask` | Ask the AI | LLM Q&A interface |

### 8.2 Component List

**Layout:**
- `AppShell` — sidebar nav + header
- `Sidebar` — nav links with active state
- `Header` — company name + data status indicator

**Dashboard (`/`):**
- `RunwayCard` — big number: months remaining + confidence badge
- `BurnRateCard` — avg monthly burn
- `RevenueCard` — avg monthly revenue + MoM growth %
- `CashBalanceCard` — current cash on hand
- `RunwayTimelineChart` — area chart: cash over time (historical + projected)
- `BurnRateChart` — grouped bar: gross burn vs revenue by month
- `RevenueTrendChart` — line chart: revenue by month
- `ExpenseBreakdownChart` — donut chart: expense categories
- `AlertsBanner` — dismissable alert cards (critical/warning/info)

**Upload (`/upload`):**
- `FileDropzone` — drag-and-drop CSV upload
- `TemplateSelector` — pick Stripe / Bank / Payroll / Generic
- `ColumnMapper` — table UI: CSV column → canonical field mapping
- `UploadPreview` — first 10 rows preview post-parse
- `CompanyConfigForm` — set cash on hand, growth assumption

**Sandbox (`/sandbox`):**
- `ScenarioPanel` — all toggles/sliders
- `CutInfraSlider` — 0–100% slider
- `CutSaasSlider` — 0–100% slider
- `PriceChangeSlider` — -50% to +200% slider
- `RevenueDropSlider` — 0–100% slider
- `AddHireForm` — role + salary input, add multiple
- `ScenarioResultCard` — shows new runway, delta badge, new burn
- `ScenarioRunwayChart` — overlays baseline vs scenario runway

**Cashflow River (`/cashflow`):**
- `SankeyChart` — full-width Sankey diagram (use `d3-sankey` or `recharts`)
- `PeriodSelector` — month range picker

**Leaks (`/leaks`):**
- `LeakCard` — individual leak finding with vendor, amount, flag
- `AlertList` — threshold alerts list

**Ask AI (`/ask`):**
- `QuestionInput` — text input + send button
- `StarterQuestions` — clickable suggestion chips
- `AnswerCard` — formatted LLM response with cited numbers
- `ConversationHistory` — scrollable chat history (session only)

### 8.3 Chart Requirements

| Chart | Library | Key Config |
|-------|---------|------------|
| Runway Timeline | Recharts `AreaChart` | Dual area: historical (solid) + projected (dashed). X-axis: months. Y-axis: cash ($). Vertical line at "today". |
| Burn Rate | Recharts `BarChart` | Grouped bars: gross burn (red) + revenue (green) per month. Net burn as line overlay. |
| Revenue Trend | Recharts `LineChart` | Line + dots. Add 3-month rolling avg as secondary line. |
| Expense Breakdown | Recharts `PieChart` | Donut style. Legend with $ amounts + %. |
| Cashflow River | `d3-sankey` or `@nivo/sankey` | Nodes: Revenue → Net Cash → [Expense Categories]. Color by category. |

---

## 9. Build Plan

### Phase 1 — Foundation (Hours 0–3)

**Goal:** Repo scaffolded, data pipeline working, metrics engine returning correct numbers.

- [ ] Init Next.js 14 app with TypeScript + Tailwind
- [ ] Init FastAPI backend with project structure
- [ ] Create `/backend/data/demo/` with 2 sample datasets
- [ ] Implement CSV parser + column mapper (backend)
- [ ] Implement `POST /api/upload` endpoint
- [ ] Implement canonical data models (Pydantic)
- [ ] Implement metrics engine: burn, runway, revenue trend, breakdown
- [ ] Implement `GET /api/metrics/summary` endpoint
- [ ] Verify: hit endpoint with demo data, confirm correct numbers

### Phase 2 — Dashboard (Hours 3–7)

**Goal:** Main dashboard fully functional with real data.

- [ ] Build `AppShell` + `Sidebar` layout
- [ ] Build 4 KPI cards (runway, burn, revenue, cash)
- [ ] Build `RunwayTimelineChart` (area chart)
- [ ] Build `BurnRateChart` (bar chart)
- [ ] Build `RevenueTrendChart` (line chart)
- [ ] Build `ExpenseBreakdownChart` (donut)
- [ ] Build `AlertsBanner` component
- [ ] Wire all components to `GET /api/metrics/summary`
- [ ] Verify: dashboard loads with demo data, all charts render

### Phase 3 — Upload Flow (Hours 7–9)

**Goal:** User can upload a CSV and see their own data.

- [ ] Build `FileDropzone` + `TemplateSelector`
- [ ] Build `ColumnMapper` UI
- [ ] Build `UploadPreview` table
- [ ] Build `CompanyConfigForm`
- [ ] Wire upload flow to `POST /api/upload`
- [ ] Verify: upload demo CSV, see data reflected in dashboard

### Phase 4 — Sandbox + Leaks (Hours 9–12)

**Goal:** Scenario sandbox and leak finder working.

- [ ] Implement sandbox simulation logic (backend)
- [ ] Implement `POST /api/sandbox/simulate`
- [ ] Implement Silent Leak Finder heuristics
- [ ] Build `ScenarioPanel` with all sliders
- [ ] Build `ScenarioResultCard` + `ScenarioRunwayChart`
- [ ] Build `LeakCard` + `AlertList` on `/leaks` page
- [ ] Verify: toggle sliders, see runway change; leaks detected on demo data

### Phase 5 — Cashflow River + LLM (Hours 12–15)

**Goal:** Sankey diagram and AI Q&A working.

- [ ] Implement Sankey data endpoint
- [ ] Build `SankeyChart` component
- [ ] Implement `POST /api/llm/ask` with metrics summary injection
- [ ] Build `/ask` page with chat UI
- [ ] Build starter question chips
- [ ] Verify: Sankey renders; ask "how long can we last?" and get a number-cited answer

### Phase 6 — Polish + Demo Prep (Hour 15–16)

**Goal:** Demo-ready, no crashes.

- [ ] Load demo dataset by default on first visit
- [ ] Add loading states to all charts
- [ ] Add error boundaries
- [ ] Test full flow: upload → dashboard → sandbox → ask AI
- [ ] Prepare demo script (see Section 10)

---

## 10. Demo Plan

### Demo Script (5 minutes)

1. **Hook (30s):** "Most startup founders don't know their exact runway right now. This does."
2. **Upload (45s):** Drag in `demo_saas_startup.csv`. Show column mapper auto-detecting Stripe format. Hit import.
3. **Dashboard (60s):** Point to runway number + confidence score. Walk through burn chart, revenue trend, expense donut.
4. **Alerts (30s):** Show the `BURN_ACCELERATING` alert. Click to Leaks page — show Datadog recurring charge flagged.
5. **Sandbox (60s):** Toggle "Cut SaaS tools 50%" + "Price increase 10%". Watch runway jump from 14 to 18 months live.
6. **Cashflow River (30s):** Show Sankey — "this is where every dollar goes."
7. **Ask AI (60s):** Type "If I hire 2 engineers at $160k, what happens?" — show cited response.
8. **Close (15s):** "One CSV. Full financial clarity. Built in 16 hours."

### Fallback Plan

| Risk | Fallback |
|------|---------|
| LLM API key not available | Pre-cache 3 canned responses for the 3 demo questions |
| Sankey library issues | Replace with stacked bar chart showing same data |
| Upload flow breaks | Pre-load demo data on startup, skip upload in demo |
| Backend crashes | Serve static JSON from `/public/demo-metrics.json` via frontend-only mode |
| Chart renders blank | Add `<pre>{JSON.stringify(data)}</pre>` fallback display |

---

## 11. Sample Datasets

### Dataset 1: `/backend/data/demo/demo_saas_startup.csv`

SaaS startup, 12 employees, $45k MRR, ~14 months runway. Includes:
- 6 months of bank transactions
- Payroll entries for 12 employees
- Stripe MRR entries
- Intentional "leaks": Datadog overcharge, unused Figma seats, duplicate AWS charge

### Dataset 2: `/backend/data/demo/demo_ecommerce.csv`

E-commerce company, 8 employees, seasonal revenue, ~6 months runway (triggers critical alerts). Includes:
- Declining revenue trend (triggers `REVENUE_DECLINING`)
- Accelerating burn (triggers `BURN_ACCELERATING`)
- Good for showing "danger state" of the dashboard
