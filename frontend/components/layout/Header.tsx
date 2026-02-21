'use client';
import { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { getDataStatus } from '@/lib/api';
import type { DataStatus } from '@/lib/types';

export default function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const [status, setStatus] = useState<DataStatus | null>(null);

  useEffect(() => {
    getDataStatus().then(setStatus).catch(() => null);
  }, []);

  return (
    <header
      className="h-14 flex items-center justify-between px-6 sticky top-0 z-30"
      style={{
        background: 'rgba(255,255,255,0.55)',
        backdropFilter: 'saturate(200%) blur(24px)',
        WebkitBackdropFilter: 'saturate(200%) blur(24px)',
        borderBottom: '1px solid rgba(255,255,255,0.55)',
        boxShadow: '0 1px 0 rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
      }}
    >
      <div>
        <h1 className="text-[15px] font-semibold text-[#1d1d1f] tracking-tight leading-none">{title}</h1>
        {subtitle && <p className="text-[11px] text-[#aeaeb2] mt-0.5 font-medium">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {status?.has_transactions && (
          <div
            className="flex items-center gap-1.5 text-[11px] text-[#6e6e73] font-semibold px-2.5 py-1 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.6)',
              border: '1px solid rgba(255,255,255,0.7)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)',
            }}
          >
            <Database size={10} />
            <span>{status.transaction_count.toLocaleString()} transactions</span>
          </div>
        )}
        <div className={`w-2 h-2 rounded-full ${status?.has_transactions ? 'bg-[#34c759]' : 'bg-[#ff9f0a]'}`}
          style={{ boxShadow: status?.has_transactions ? '0 0 6px rgba(52,199,89,0.5)' : '0 0 6px rgba(255,159,10,0.5)' }}
        />
      </div>
    </header>
  );
}
