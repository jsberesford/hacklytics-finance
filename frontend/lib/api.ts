import type {
  CashflowData, CompanyConfig, DataStatus, LLMResponse, MetricsSummary,
  ScenarioParams, ScenarioResult, UploadResult,
} from './types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? 'Request failed');
  }
  return res.json();
}

export const getMetricsSummary = (months = 6) =>
  req<MetricsSummary>(`/api/metrics/summary?months=${months}`);

export const getDataStatus = () =>
  req<DataStatus>('/api/data/status');

export const resetData = () =>
  req<{ status: string }>('/api/data/reset', { method: 'POST' });

export const uploadCSV = (file: File, template: string, columnMap?: Record<string, string>) => {
  const form = new FormData();
  form.append('file', file);
  form.append('template', template);
  if (columnMap) form.append('column_map', JSON.stringify(columnMap));
  return req<UploadResult>('/api/upload', { method: 'POST', body: form });
};

export const simulateScenario = (params: ScenarioParams) =>
  req<ScenarioResult>('/api/sandbox/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

export const askLLM = (question: string) =>
  req<LLMResponse>('/api/llm/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

export const getCashflow = async (): Promise<CashflowData> => {
  const m = await req<MetricsSummary>('/api/metrics/summary?months=6');
  const sankey = m.sankey ?? { nodes: [], links: [] };
  const totalIn = m.burn_by_month.reduce((s, b) => s + b.revenue, 0);
  const totalOut = m.burn_by_month.reduce((s, b) => s + b.gross_burn, 0);
  const exp = m.expense_breakdown as Record<string, number> ?? {};
  const LABELS: Record<string, string> = { payroll: 'Payroll', infrastructure: 'Infrastructure', saas_tools: 'SaaS Tools', marketing: 'Marketing', office: 'Office', legal: 'Legal', other: 'Other' };
  const outflows = Object.entries(exp).filter(([, v]) => v > 0).map(([k, v]) => ({ category: LABELS[k] ?? k, amount: v, pct: totalOut > 0 ? Math.round((v / totalOut) * 100) : 0 })).sort((a, b) => b.amount - a.amount);
  return { sankey, summary: { total_in: totalIn, total_out: totalOut }, by_category: { outflows } };
};

export const getConfig = () =>
  req<CompanyConfig>('/api/config');

export const updateConfig = (cfg: Partial<CompanyConfig>) =>
  req<CompanyConfig>('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cfg),
  });
