'use client';
import { useEffect, useState } from 'react';
import { FlaskConical, Plus, Trash2, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { getMetricsSummary, simulateScenario } from '@/lib/api';
import type { MetricsSummary, ScenarioResult } from '@/lib/types';
import { formatCurrency, formatMonths } from '@/lib/utils';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import dynamic from 'next/dynamic';

const RunwayTimelineChart = dynamic(() => import('@/components/dashboard/RunwayTimelineChart'), { ssr: false });

function Slider({ label, value, min, max, step = 1, unit = '%', onChange, color = 'blue' }: {
  label: string; value: number; min: number; max: number; step?: number;
  unit?: string; onChange: (v: number) => void; color?: 'blue' | 'red' | 'green';
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const trackColor = color === 'red' ? '#ff3b30' : color === 'green' ? '#34c759' : '#0071e3';
  const active = value !== 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] font-medium text-[#6e6e73]">{label}</span>
        <span className={`text-[12px] font-bold sf-num ${active ? (color === 'red' ? 'text-[#cc2200]' : 'text-[#1a7f37]') : 'text-[#aeaeb2]'}`}>
          {value > 0 ? '+' : ''}{value}{unit}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))} className="w-full"
        style={{ background: `linear-gradient(to right, ${trackColor} 0%, ${trackColor} ${pct}%, rgba(0,0,0,0.10) ${pct}%, rgba(0,0,0,0.10) 100%)` }} />
      <div className="flex justify-between text-[10px] text-[#aeaeb2] font-medium mt-0.5">
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  );
}

const glassInput = {
  background: 'rgba(255,255,255,0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
  border: '1px solid rgba(255,255,255,0.6)', borderRadius: 8, padding: '6px 10px',
  fontSize: 12, fontWeight: 500, color: '#1d1d1f', outline: 'none',
};

export default function SandboxPage() {
  const [baseline, setBaseline] = useState<MetricsSummary | null>(null);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useState({ cut_infra_pct: 0, cut_saas_pct: 0, price_increase_pct: 0, revenue_drop_pct: 0, add_hires: [] as { role: string; annual_salary: number }[], reduce_headcount_n: 0 });
  const [newHire, setNewHire] = useState({ role: 'Engineer', annual_salary: 160000 });

  useEffect(() => { getMetricsSummary().then(setBaseline); }, []);
  useEffect(() => {
    if (!baseline) return;
    const t = setTimeout(async () => { setLoading(true); try { setResult(await simulateScenario(params)); } finally { setLoading(false); } }, 300);
    return () => clearTimeout(t);
  }, [params, baseline]);

  const set = (key: string) => (v: number) => setParams(p => ({ ...p, [key]: v }));
  const addHire = () => { setParams(p => ({ ...p, add_hires: [...p.add_hires, { ...newHire }] })); setNewHire({ role: 'Engineer', annual_salary: 160000 }); };
  const removeHire = (i: number) => setParams(p => ({ ...p, add_hires: p.add_hires.filter((_, idx) => idx !== i) }));
  const resetAll = () => setParams({ cut_infra_pct: 0, cut_saas_pct: 0, price_increase_pct: 0, revenue_drop_pct: 0, add_hires: [], reduce_headcount_n: 0 });

  const delta = result?.runway_delta ?? 0;
  const baseRunway = baseline?.runway_months ?? 0;
  const scenarioRunway = result?.runway_months ?? baseRunway;

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Scenario Lab" subtitle="Model what-if changes to your runway" />
      <div className="px-6 py-5">
        <div className="grid grid-cols-3 gap-4">

          {/* Controls panel */}
          <div className="col-span-1 glass-card overflow-hidden" style={{ padding: 0 }}>
            <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.4)' }}>
              <div className="flex items-center gap-2">
                <FlaskConical size={14} className="text-[#af52de]" strokeWidth={2} />
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Controls</h3>
              </div>
              <button onClick={resetAll} className="text-[11px] font-semibold text-[#0071e3] flex items-center gap-1 hover:opacity-70 transition-opacity">
                <RefreshCw size={10} /> Reset
              </button>
            </div>
            <div className="px-5 py-4 space-y-6">
              <div>
                <p className="text-[10px] font-bold text-[#aeaeb2] uppercase tracking-[0.08em] mb-3">Cost Reductions</p>
                <div className="space-y-4">
                  <Slider label="Cut Infrastructure" value={params.cut_infra_pct} min={0} max={100} onChange={set('cut_infra_pct')} color="green" />
                  <Slider label="Cut SaaS Tools" value={params.cut_saas_pct} min={0} max={100} onChange={set('cut_saas_pct')} color="green" />
                  <Slider label="Reduce Headcount" value={params.reduce_headcount_n} min={0} max={20} unit=" ppl" onChange={set('reduce_headcount_n')} color="green" />
                </div>
              </div>
              <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 16 }}>
                <p className="text-[10px] font-bold text-[#aeaeb2] uppercase tracking-[0.08em] mb-3">Revenue</p>
                <div className="space-y-4">
                  <Slider label="Price Increase" value={params.price_increase_pct} min={0} max={200} onChange={set('price_increase_pct')} color="green" />
                  <Slider label="Revenue Drop" value={params.revenue_drop_pct} min={0} max={100} onChange={set('revenue_drop_pct')} color="red" />
                </div>
              </div>
              <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 16 }}>
                <p className="text-[10px] font-bold text-[#aeaeb2] uppercase tracking-[0.08em] mb-3">Add Hires</p>
                {params.add_hires.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 mb-2 p-2 rounded-[8px]"
                    style={{ background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.55)' }}>
                    <span className="text-[12px] text-[#1d1d1f] font-medium flex-1">{h.role}</span>
                    <span className="text-[11px] text-[#6e6e73] sf-num">{formatCurrency(h.annual_salary, true)}/yr</span>
                    <button onClick={() => removeHire(i)} className="text-[#aeaeb2] hover:text-[#ff3b30] transition-colors"><Trash2 size={12} /></button>
                  </div>
                ))}
                <div className="flex gap-2 mt-2">
                  <input value={newHire.role} onChange={e => setNewHire(h => ({ ...h, role: e.target.value }))} placeholder="Role" style={{ ...glassInput, flex: 1 }} />
                  <input type="number" value={newHire.annual_salary} onChange={e => setNewHire(h => ({ ...h, annual_salary: parseInt(e.target.value) || 0 }))} style={{ ...glassInput, width: 80 }} />
                  <button onClick={addHire} className="w-8 h-8 rounded-[8px] flex items-center justify-center transition-all"
                    style={{ background: 'rgba(0,113,227,0.10)', border: '1px solid rgba(0,113,227,0.22)', color: '#0071e3' }}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="col-span-2 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Baseline Runway', val: formatMonths(baseRunway), color: '#1d1d1f', bg: 'rgba(255,255,255,0.55)', border: 'rgba(255,255,255,0.65)', glow: '' },
                { label: 'Change', val: loading ? '…' : delta === 0 ? '—' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)} mo`, color: delta > 0 ? '#1a7f37' : delta < 0 ? '#cc2200' : '#aeaeb2', bg: delta > 0 ? 'rgba(52,199,89,0.10)' : delta < 0 ? 'rgba(255,59,48,0.10)' : 'rgba(255,255,255,0.55)', border: delta > 0 ? 'rgba(52,199,89,0.25)' : delta < 0 ? 'rgba(255,59,48,0.25)' : 'rgba(255,255,255,0.65)', icon: delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : null },
                { label: 'Scenario Runway', val: loading ? '…' : formatMonths(scenarioRunway), color: delta > 0 ? '#1a7f37' : delta < 0 ? '#cc2200' : '#1d1d1f', bg: 'rgba(255,255,255,0.55)', border: 'rgba(255,255,255,0.65)' },
              ].map((card: any) => (
                <div key={card.label} className="rounded-[20px] p-4 text-center"
                  style={{ background: card.bg, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: `1px solid ${card.border}`, boxShadow: '0 4px 16px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)' }}>
                  <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide mb-2">{card.label}</p>
                  <div className="flex items-center justify-center gap-1 text-[20px] font-bold sf-num tracking-tight" style={{ color: card.color }}>
                    {card.icon && <card.icon size={15} strokeWidth={2.5} />}
                    {card.val}
                  </div>
                </div>
              ))}
            </div>

            {result && (
              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide mb-2">New Monthly Burn</p>
                  <p className="text-[20px] font-bold text-[#1d1d1f] sf-num tracking-tight">{formatCurrency(result.avg_burn)}</p>
                  <p className={`text-[12px] font-semibold mt-1 ${result.burn_delta < 0 ? 'text-[#1a7f37]' : 'text-[#cc2200]'}`}>
                    {result.burn_delta < 0 ? '↓ ' : '↑ '}{formatCurrency(Math.abs(result.burn_delta))} vs baseline
                  </p>
                </Card>
                <Card>
                  <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide mb-2">Confidence</p>
                  <p className="text-[20px] font-bold text-[#1d1d1f] sf-num tracking-tight">{result.confidence_score}%</p>
                  <p className="text-[12px] text-[#aeaeb2] font-medium mt-1">Scenario estimate</p>
                </Card>
              </div>
            )}

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Scenario Projection</h3>
                {loading && <RefreshCw size={12} className="text-[#aeaeb2] animate-spin" />}
              </div>
              <RunwayTimelineChart data={result?.runway_projection ?? baseline?.runway_projection ?? []} loading={false} />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
