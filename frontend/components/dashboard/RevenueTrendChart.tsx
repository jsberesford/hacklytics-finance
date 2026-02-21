'use client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency, formatMonthLabel } from '@/lib/utils';
import type { RevenueByMonth } from '@/lib/types';
import Skeleton from '@/components/ui/Skeleton';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.7)', borderRadius: 12, padding: '10px 14px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
    }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{formatMonthLabel(label)}</p>
      <p style={{ fontSize: 16, fontWeight: 700, color: '#34c759', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{formatCurrency(payload[0]?.value)}</p>
    </div>
  );
};

export default function RevenueTrendChart({ data, loading }: { data: RevenueByMonth[]; loading?: boolean }) {
  if (loading) return <Skeleton className="h-52 w-full" />;
  const nonZero = (data ?? []).filter(d => d.amount > 0);
  if (!nonZero.length) return <div className="h-52 flex items-center justify-center text-[#aeaeb2] text-sm font-medium">No revenue data</div>;

  return (
    <ResponsiveContainer width="100%" height={210}>
      <LineChart data={nonZero} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="0" stroke="rgba(0,0,0,0.06)" vertical={false} />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={v => formatCurrency(v, true)} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} width={56} />
        <Tooltip content={<CustomTooltip />} />
        <Line type="monotone" dataKey="amount" name="Revenue" stroke="#34c759" strokeWidth={2.5}
          dot={{ r: 4, fill: '#34c759', strokeWidth: 0 }} activeDot={{ r: 5, fill: '#34c759', strokeWidth: 0 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
