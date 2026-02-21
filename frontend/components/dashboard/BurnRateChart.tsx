'use client';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency, formatMonthLabel } from '@/lib/utils';
import type { BurnByMonth } from '@/lib/types';
import Skeleton from '@/components/ui/Skeleton';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.7)', borderRadius: 12, padding: '10px 14px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
    }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>{formatMonthLabel(label)}</p>
      {payload.map((p: any) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: '#6e6e73', fontWeight: 500 }}>{p.name}</span>
          <span style={{ fontSize: 12, color: '#1d1d1f', fontWeight: 700, marginLeft: 'auto', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function BurnRateChart({ data, loading }: { data: BurnByMonth[]; loading?: boolean }) {
  if (loading) return <Skeleton className="h-52 w-full" />;
  if (!data?.length) return <div className="h-52 flex items-center justify-center text-[#aeaeb2] text-sm font-medium">No burn data</div>;

  return (
    <ResponsiveContainer width="100%" height={210}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="0" stroke="rgba(0,0,0,0.06)" vertical={false} />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={v => formatCurrency(v, true)} tick={{ fill: '#aeaeb2', fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} width={56} />
        <Tooltip content={<CustomTooltip />} />
        <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11, fontWeight: 600, color: '#6e6e73', paddingTop: 10 }} />
        <Bar dataKey="gross_burn" name="Gross Burn" fill="#ff3b30" fillOpacity={0.65} radius={[4,4,0,0]} maxBarSize={36} />
        <Bar dataKey="revenue" name="Revenue" fill="#34c759" fillOpacity={0.65} radius={[4,4,0,0]} maxBarSize={36} />
        <Line type="monotone" dataKey="net_burn" name="Net Burn" stroke="#ff9f0a" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
