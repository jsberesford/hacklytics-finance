'use client';
import { useEffect, useState } from 'react';
import { Waves } from 'lucide-react';
import { getCashflow } from '@/lib/api';
import type { CashflowData } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Skeleton from '@/components/ui/Skeleton';
import dynamic from 'next/dynamic';

const SankeyChart = dynamic(() => import('@/components/cashflow/SankeyChart'), { ssr: false });

export default function CashflowPage() {
  const [data, setData] = useState<CashflowData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { getCashflow().then(setData).finally(() => setLoading(false)); }, []);

  const totalIn = data?.summary?.total_in ?? 0;
  const totalOut = data?.summary?.total_out ?? 0;
  const net = totalIn - totalOut;

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Cash Flow" subtitle="Where money comes in and goes out" />
      <div className="px-6 py-5">

        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: 'Total Inflows', val: formatCurrency(totalIn), color: '#1a7f37', bg: 'rgba(52,199,89,0.10)', border: 'rgba(52,199,89,0.22)' },
            { label: 'Total Outflows', val: formatCurrency(totalOut), color: '#cc2200', bg: 'rgba(255,59,48,0.08)', border: 'rgba(255,59,48,0.22)' },
            { label: 'Net Cash Flow', val: formatCurrency(net), color: net >= 0 ? '#1a7f37' : '#cc2200', bg: net >= 0 ? 'rgba(52,199,89,0.10)' : 'rgba(255,59,48,0.08)', border: net >= 0 ? 'rgba(52,199,89,0.22)' : 'rgba(255,59,48,0.22)' },
          ].map(c => (
            <div key={c.label} className="rounded-[20px] p-5"
              style={{ background: c.bg, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, boxShadow: '0 4px 16px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.7)' }}>
              <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wide mb-2">{c.label}</p>
              <p className="text-[24px] font-bold sf-num tracking-tight" style={{ color: c.color }}>{loading ? '—' : c.val}</p>
            </div>
          ))}
        </div>

        <Card padding={false}>
          <div className="px-5 py-4 flex items-center gap-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.4)' }}>
            <Waves size={14} className="text-[#5ac8fa]" strokeWidth={2} />
            <h3 className="text-[14px] font-semibold text-[#1d1d1f] tracking-tight">Cash Flow River</h3>
            <span className="ml-auto text-[11px] text-[#aeaeb2] font-medium">Sankey diagram</span>
          </div>
          <div className="p-5">
            {loading ? <Skeleton className="h-72 w-full" />
            : !data?.sankey ? (
              <div className="h-72 flex items-center justify-center text-[#aeaeb2] text-sm font-medium">No cashflow data available</div>
            ) : (
              <SankeyChart data={data.sankey} />
            )}
          </div>
        </Card>

        {data?.by_category && (
          <div className="grid grid-cols-2 gap-4 mt-4">
            {['inflows', 'outflows'].map(dir => (
              <Card key={dir}>
                <h4 className="text-[13px] font-semibold text-[#1d1d1f] tracking-tight mb-3 capitalize">{dir}</h4>
                <div className="space-y-2">
                  {(data.by_category as any)[dir]?.map((item: any) => (
                    <div key={item.category} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[12px] font-medium text-[#6e6e73] truncate">{item.category}</span>
                          <span className="text-[12px] font-semibold text-[#1d1d1f] sf-num">{formatCurrency(item.amount, true)}</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.06)' }}>
                          <div className="h-full rounded-full" style={{
                            width: `${item.pct ?? 0}%`,
                            background: dir === 'inflows' ? '#34c759' : '#ff3b30',
                            opacity: 0.7,
                          }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
