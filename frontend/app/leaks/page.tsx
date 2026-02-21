'use client';
import { useEffect, useState } from 'react';
import { Bug, AlertTriangle, XCircle, Info, TrendingUp, Repeat, Zap, HelpCircle } from 'lucide-react';
import { getMetricsSummary } from '@/lib/api';
import type { MetricsSummary } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Skeleton from '@/components/ui/Skeleton';

const leakConfig = {
  recurring_subscription: { icon: Repeat, label: 'Subscription', badge: 'amber' as const, color: '#b36200', bg: 'rgba(255,159,10,0.08)', border: 'rgba(255,159,10,0.22)' },
  spike: { icon: TrendingUp, label: 'Spike', badge: 'red' as const, color: '#cc2200', bg: 'rgba(255,59,48,0.08)', border: 'rgba(255,59,48,0.22)' },
  high_frequency: { icon: Zap, label: 'High Frequency', badge: 'purple' as const, color: '#8b3db8', bg: 'rgba(175,82,222,0.08)', border: 'rgba(175,82,222,0.22)' },
  uncategorized_spend: { icon: HelpCircle, label: 'Uncategorized', badge: 'blue' as const, color: '#0058b8', bg: 'rgba(0,113,227,0.07)', border: 'rgba(0,113,227,0.20)' },
};

const alertConfig = {
  critical: { icon: XCircle, color: '#cc2200', bg: 'rgba(255,59,48,0.08)', border: 'rgba(255,59,48,0.22)' },
  warning: { icon: AlertTriangle, color: '#b36200', bg: 'rgba(255,159,10,0.08)', border: 'rgba(255,159,10,0.22)' },
  info: { icon: Info, color: '#0058b8', bg: 'rgba(0,113,227,0.07)', border: 'rgba(0,113,227,0.20)' },
};

export default function LeaksPage() {
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { getMetricsSummary().then(setMetrics).finally(() => setLoading(false)); }, []);

  const leaks = metrics?.leaks ?? [];
  const alerts = metrics?.alerts ?? [];
  const totalLeakCost = leaks.reduce((s, l) => s + (l.monthly_cost ?? 0), 0);

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Leak Finder" subtitle="Heuristic detection of recurring and unusual charges" />
      <div className="px-6 py-5">

        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: 'Findings', val: loading ? '—' : leaks.length.toString(), sub: 'Potential issues', color: '#1d1d1f' },
            { label: 'Est. Monthly Exposure', val: loading ? '—' : formatCurrency(totalLeakCost), sub: 'Across flagged vendors', color: '#b36200' },
            { label: 'Active Alerts', val: loading ? '—' : alerts.length.toString(), sub: 'Threshold violations', color: '#1d1d1f' },
          ].map(c => (
            <Card key={c.label}>
              <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide mb-2">{c.label}</p>
              <p className="text-[24px] font-bold sf-num tracking-tight" style={{ color: c.color }}>{c.val}</p>
              <p className="text-[12px] text-[#aeaeb2] font-medium mt-1">{c.sub}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Bug size={14} className="text-[#ff9f0a]" strokeWidth={2} />
              <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Silent Leaks</h3>
              <span className="ml-auto text-[11px] font-semibold text-[#aeaeb2]">Rule-based</span>
            </div>
            {loading ? <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20" />)}</div>
            : leaks.length === 0 ? (
              <Card>
                <div className="text-center py-8">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2"
                    style={{ background: 'rgba(52,199,89,0.12)', border: '1px solid rgba(52,199,89,0.25)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}>
                    <span className="text-[#34c759] text-lg">✓</span>
                  </div>
                  <p className="text-[13px] font-semibold text-[#1d1d1f]">No leaks detected</p>
                  <p className="text-[12px] text-[#aeaeb2] font-medium mt-1">Upload more data to analyze</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {leaks.map((leak, i) => {
                  const cfg = leakConfig[leak.type] ?? leakConfig.uncategorized_spend;
                  const Icon = cfg.icon;
                  return (
                    <div key={i} className="rounded-[16px] p-4"
                      style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)' }}>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-[8px] flex items-center justify-center flex-shrink-0"
                          style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.7)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)' }}>
                          <Icon size={14} style={{ color: cfg.color }} strokeWidth={2} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-[13px] font-semibold text-[#1d1d1f] truncate">{leak.vendor}</p>
                            <Badge variant={cfg.badge}>{cfg.label}</Badge>
                          </div>
                          <p className="text-[12px] text-[#6e6e73] font-medium mb-2">{leak.flag}</p>
                          <div className="flex items-center gap-3 text-[11px] font-semibold">
                            {leak.monthly_cost != null && <span className="text-[#1d1d1f] sf-num">{formatCurrency(leak.monthly_cost)}/mo</span>}
                            {leak.occurrences != null && <span className="text-[#aeaeb2]">{leak.occurrences}×</span>}
                            {leak.latest_amount != null && <span className="sf-num" style={{ color: '#cc2200' }}>Latest: {formatCurrency(leak.latest_amount)}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={14} className="text-[#ff3b30]" strokeWidth={2} />
              <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Threshold Alerts</h3>
            </div>
            {loading ? <div className="space-y-3">{[1,2].map(i => <Skeleton key={i} className="h-14" />)}</div>
            : alerts.length === 0 ? (
              <Card>
                <div className="text-center py-8">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2"
                    style={{ background: 'rgba(52,199,89,0.12)', border: '1px solid rgba(52,199,89,0.25)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)' }}>
                    <span className="text-[#34c759] text-lg">✓</span>
                  </div>
                  <p className="text-[13px] font-semibold text-[#1d1d1f]">All clear</p>
                  <p className="text-[12px] text-[#aeaeb2] font-medium mt-1">No threshold violations</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {alerts.map(alert => {
                  const cfg = alertConfig[alert.severity];
                  const Icon = cfg.icon;
                  return (
                    <div key={alert.id} className="rounded-[16px] p-4"
                      style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)' }}>
                      <div className="flex items-center gap-3">
                        <Icon size={15} style={{ color: cfg.color }} strokeWidth={2} />
                        <div>
                          <p className="text-[13px] font-semibold" style={{ color: cfg.color }}>{alert.message}</p>
                          <p className="text-[11px] text-[#aeaeb2] font-medium mt-0.5">{alert.id}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
