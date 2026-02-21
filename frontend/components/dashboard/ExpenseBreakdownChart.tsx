'use client';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import type { ExpenseBreakdown } from '@/lib/types';
import Skeleton from '@/components/ui/Skeleton';

const COLORS: Record<string, string> = {
  payroll: '#0071e3', infrastructure: '#af52de', saas_tools: '#5ac8fa',
  marketing: '#ff9f0a', office: '#34c759', legal: '#ff3b30', other: '#aeaeb2',
};
const LABELS: Record<string, string> = {
  payroll: 'Payroll', infrastructure: 'Infrastructure', saas_tools: 'SaaS Tools',
  marketing: 'Marketing', office: 'Office', legal: 'Legal', other: 'Other',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div style={{
      background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.7)', borderRadius: 12, padding: '10px 14px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
    }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.name}</p>
      <p style={{ fontSize: 15, fontWeight: 700, color: '#1d1d1f', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(item.value)}</p>
      <p style={{ fontSize: 11, color: '#aeaeb2', fontWeight: 600 }}>{item.payload.pct}% of total</p>
    </div>
  );
};

export default function ExpenseBreakdownChart({ data, loading }: { data: ExpenseBreakdown; loading?: boolean }) {
  if (loading) return <Skeleton className="h-44 w-full" />;
  if (!data) return null;

  const total = Object.values(data).reduce((a, b) => a + b, 0);
  const chartData = Object.entries(data)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: LABELS[k] ?? k, value: v, color: COLORS[k] ?? '#aeaeb2', pct: total > 0 ? Math.round((v / total) * 100) : 0 }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="flex gap-4 items-center">
      <div className="flex-shrink-0">
        <ResponsiveContainer width={150} height={150}>
          <PieChart>
            <Pie data={chartData} cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={2} dataKey="value" strokeWidth={0}>
              {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex-1 space-y-2 min-w-0">
        {chartData.map(item => (
          <div key={item.name} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
            <span className="text-[12px] text-[#6e6e73] font-medium flex-1 truncate">{item.name}</span>
            <span className="text-[12px] text-[#1d1d1f] font-semibold sf-num">{formatCurrency(item.value, true)}</span>
            <span className="text-[11px] text-[#aeaeb2] font-medium w-7 text-right">{item.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
