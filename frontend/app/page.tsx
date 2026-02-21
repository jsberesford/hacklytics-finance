'use client';
import { useEffect, useState } from 'react';
import { TrendingDown, TrendingUp, DollarSign, Clock, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { getMetricsSummary } from '@/lib/api';
import type { MetricsSummary } from '@/lib/types';
import { formatCurrency, formatMonths, formatPct } from '@/lib/utils';
import Header from '@/components/layout/Header';
import KpiCard from '@/components/dashboard/KpiCard';
import AlertsBanner from '@/components/dashboard/AlertsBanner';
import Card from '@/components/ui/Card';
import Skeleton from '@/components/ui/Skeleton';
import dynamic from 'next/dynamic';

const RunwayTimelineChart = dynamic(() => import('@/components/dashboard/RunwayTimelineChart'), { ssr: false });
const BurnRateChart = dynamic(() => import('@/components/dashboard/BurnRateChart'), { ssr: false });
const RevenueTrendChart = dynamic(() => import('@/components/dashboard/RevenueTrendChart'), { ssr: false });
const ExpenseBreakdownChart = dynamic(() => import('@/components/dashboard/ExpenseBreakdownChart'), { ssr: false });

function RunwayHeroCard({ metrics, loading }: { metrics: MetricsSummary | null; loading: boolean }) {
  const runway = metrics?.runway_months ?? 0;
  const isGood = runway >= 12 || runway >= 9999;
  const isMid = runway >= 6 && runway < 12;

  const color = isGood ? '#34c759' : isMid ? '#ff9f0a' : '#ff3b30';
  const gradientBg = isGood
    ? 'linear-gradient(135deg, rgba(52,199,89,0.18) 0%, rgba(52,199,89,0.06) 100%)'
    : isMid
    ? 'linear-gradient(135deg, rgba(255,159,10,0.18) 0%, rgba(255,159,10,0.06) 100%)'
    : 'linear-gradient(135deg, rgba(255,59,48,0.18) 0%, rgba(255,59,48,0.06) 100%)';
  const borderColor = isGood ? 'rgba(52,199,89,0.30)' : isMid ? 'rgba(255,159,10,0.30)' : 'rgba(255,59,48,0.30)';
  const glowColor = isGood ? 'rgba(52,199,89,0.20)' : isMid ? 'rgba(255,159,10,0.20)' : 'rgba(255,59,48,0.20)';

  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-3 w-16 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
          <div className="h-10 w-32 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
          <div className="h-3 w-24 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-[20px] p-5 relative overflow-hidden"
      style={{
        background: gradientBg,
        backdropFilter: 'saturate(180%) blur(24px)',
        WebkitBackdropFilter: 'saturate(180%) blur(24px)',
        border: `1px solid ${borderColor}`,
        boxShadow: `0 8px 32px ${glowColor}, 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(0,0,0,0.04)`,
      }}
    >
      {/* Specular highlight */}
      <div className="absolute inset-0 rounded-[20px] pointer-events-none"
        style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 50%)' }} />

      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <span className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.07em]">Runway</span>
          <div className="w-7 h-7 rounded-[8px] flex items-center justify-center"
            style={{ background: `${color}22`, border: `1px solid ${color}44`, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.5)` }}>
            <Clock size={13} style={{ color }} strokeWidth={2.5} />
          </div>
        </div>
        <div className="text-[28px] font-bold sf-num leading-none mb-1.5 tracking-tight" style={{ color }}>
          {formatMonths(runway)}
        </div>
        <div className="text-[12px] font-semibold text-[#6e6e73]">
          Confidence: <span className="text-[#1d1d1f]">{metrics?.confidence_score ?? '—'}%</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMetricsSummary(6).then(setMetrics).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const momGrowth = metrics?.mom_revenue_growth_pct ?? 0;
  const netBurn = metrics?.avg_monthly_burn ?? 0;

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Dashboard" subtitle={metrics?.company_name} />

      <div className="flex-1 px-6 py-5">
        {error && (
          <div className="mb-4 px-4 py-3 rounded-[14px] text-[13px] font-semibold" style={{
            background: 'rgba(255,59,48,0.08)', border: '1px solid rgba(255,59,48,0.20)',
            backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', color: '#cc2200',
          }}>
            Backend error: {error} — make sure the backend is running on port 8000.
          </div>
        )}

        {metrics?.alerts && <AlertsBanner alerts={metrics.alerts} />}

        {/* KPI Row */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <RunwayHeroCard metrics={metrics} loading={loading} />

          <KpiCard
            label="Monthly Burn"
            value={loading ? '—' : formatCurrency(Math.abs(netBurn))}
            sub={netBurn <= 0 ? 'Cash flow positive' : 'Net cash out / month'}
            subColor={netBurn <= 0 ? 'text-[#1a7f37]' : 'text-[#cc2200]'}
            icon={TrendingDown}
            iconGradient="linear-gradient(135deg, #ff3b30, #ff6b6b)"
            iconShadow="0 2px 8px rgba(255,59,48,0.35)"
            loading={loading}
          />

          <KpiCard
            label="Monthly Revenue"
            value={loading ? '—' : formatCurrency(metrics?.avg_monthly_revenue)}
            sub={loading ? '' : `${formatPct(momGrowth)} MoM`}
            subColor={momGrowth >= 0 ? 'text-[#1a7f37]' : 'text-[#cc2200]'}
            icon={TrendingUp}
            iconGradient="linear-gradient(135deg, #34c759, #30d158)"
            iconShadow="0 2px 8px rgba(52,199,89,0.35)"
            loading={loading}
          />

          <KpiCard
            label="Cash on Hand"
            value={loading ? '—' : formatCurrency(metrics?.current_cash)}
            sub={loading ? '' : `As of ${metrics?.as_of_date ?? '—'}`}
            icon={DollarSign}
            iconGradient="linear-gradient(135deg, #0071e3, #42a5f5)"
            iconShadow="0 2px 8px rgba(0,113,227,0.35)"
            loading={loading}
          />
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-3 gap-3 mb-3">
          <Card className="col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Runway Projection</h3>
                <p className="text-[12px] text-[#aeaeb2] font-medium mt-0.5">Cash balance over time</p>
              </div>
              <span className="text-[11px] font-semibold text-[#aeaeb2] px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
                24 months
              </span>
            </div>
            <RunwayTimelineChart data={metrics?.runway_projection ?? []} loading={loading} />
          </Card>

          <Card>
            <div className="mb-4">
              <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Expenses</h3>
              <p className="text-[12px] text-[#aeaeb2] font-medium mt-0.5">Monthly avg by category</p>
            </div>
            <ExpenseBreakdownChart data={metrics?.expense_breakdown as any} loading={loading} />
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Burn vs Revenue</h3>
                <p className="text-[12px] text-[#aeaeb2] font-medium mt-0.5">Monthly comparison</p>
              </div>
            </div>
            <BurnRateChart data={metrics?.burn_by_month ?? []} loading={loading} />
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Revenue Trend</h3>
                <p className="text-[12px] text-[#aeaeb2] font-medium mt-0.5">Monthly revenue over time</p>
              </div>
              {!loading && metrics && (
                <span className={`text-[12px] font-bold sf-num flex items-center gap-0.5 ${momGrowth >= 0 ? 'text-[#1a7f37]' : 'text-[#cc2200]'}`}>
                  {momGrowth >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                  {formatPct(momGrowth)}
                </span>
              )}
            </div>
            <RevenueTrendChart data={metrics?.revenue_by_month ?? []} loading={loading} />
          </Card>
        </div>
      </div>
    </div>
  );
}
