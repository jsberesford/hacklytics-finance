import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  subColor?: string;
  icon: LucideIcon;
  iconGradient?: string;
  iconShadow?: string;
  loading?: boolean;
}

export default function KpiCard({
  label, value, sub, subColor, icon: Icon,
  iconGradient = 'linear-gradient(135deg, #0071e3, #42a5f5)',
  iconShadow = '0 2px 8px rgba(0,113,227,0.35)',
  loading,
}: KpiCardProps) {
  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="animate-pulse space-y-3">
          <div className="h-3 w-16 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
          <div className="h-8 w-28 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
          <div className="h-3 w-20 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between mb-4">
        <span className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.07em]">{label}</span>
        <div
          className="w-7 h-7 rounded-[8px] flex items-center justify-center"
          style={{ background: iconGradient, boxShadow: iconShadow }}
        >
          <Icon size={13} className="text-white" strokeWidth={2.5} />
        </div>
      </div>
      <div className="text-[26px] font-bold text-[#1d1d1f] sf-num leading-none mb-1.5 tracking-tight">
        {value}
      </div>
      {sub && (
        <div className={cn('text-[12px] font-semibold', subColor ?? 'text-[#6e6e73]')}>
          {sub}
        </div>
      )}
    </div>
  );
}
