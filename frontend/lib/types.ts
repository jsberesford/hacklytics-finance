export type TransactionType = 'expense' | 'revenue' | 'transfer' | 'payroll';
export type TransactionCategory =
  | 'payroll' | 'infrastructure' | 'saas_tools' | 'marketing'
  | 'office' | 'legal' | 'revenue' | 'investment' | 'other';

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
  occurrences?: number;
  flag: string;
}

export interface BurnByMonth {
  month: string;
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
  date_range: { start: string; end: string } | null;
  warnings: string[];
  preview: unknown[];
}

export interface DataStatus {
  has_transactions: boolean;
  has_payroll: boolean;
  has_revenue: boolean;
  transaction_count: number;
  date_range: { start: string; end: string } | null;
  last_updated: string | null;
}

export interface CashflowData {
  sankey: SankeyData;
  summary: { total_in: number; total_out: number };
  by_category?: {
    inflows?: Array<{ category: string; amount: number; pct: number }>;
    outflows?: Array<{ category: string; amount: number; pct: number }>;
  };
}

export interface CompanyConfig {
  company_name: string;
  founded_date: string;
  current_cash: number;
  monthly_revenue: number;
  growth_assumption_pct: number;
  headcount: number;
  fiscal_year_start_month: number;
  cash_source: string;
}
