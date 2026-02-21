'use client';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatMonthLabel } from '@/lib/utils';
import type { RunwayPoint } from '@/lib/types';
import Skeleton from '@/components/ui/Skeleton';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.7)',
      borderRadius: 12,
      padding: '10px 14px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
    }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{formatMonthLabel(label)}</p>
      <p style={{ fontSize: 16, fontWeight: 700, color: '#1d1d1f', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{formatCurrency(payload[0]?.value)}</p>
      {payload[0]?.payload?.projected && <p style={{ fontSize: 10, color: '#aeaeb2', fontWeight: 600, marginTop: 2 }}>Projected</p>}
    </div>
  );
};

export default function RunwayTimelineChart({ data, loading }: { data: RunwayPoint[]; loading?: boolean }) {
  if (loading) return <Skeleton className="h-52 w-full" />;
  if (!data?.length) return <div className="h-52 flex items-center justify-center text-[#aeaeb2] text-sm font-medium">No projection data</div>;

  const today = new Date().toISOString().slice(0, 7);
  const todayIdx = data.findIndex(d => d.month >= today);

  return (
    <ResponsiveContainer width="100%" height={210}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="cashGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0071e3" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#0071e3" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="0" stroke="rgba(0,0,0,0.06)" vertical={false} />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis tickFormatter={v => formatCurrency(v, true)} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} width={56} />
        <Tooltip content={<CustomTooltip />} />
        {todayIdx >= 0 && (
          <ReferenceLine x={data[todayIdx]?.month} stroke="#0071e3" strokeDasharray="4 4" strokeOpacity={0.4}
            label={{ value: 'Today', fill: '#0071e3', fontSize: 10, fontWeight: 600, position: 'top' }} />
        )}
        <Area type="monotone" dataKey="cash" stroke="#0071e3" strokeWidth={2} fill="url(#cashGrad)" dot={false} activeDot={{ r: 4, fill: '#0071e3', strokeWidth: 0 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
