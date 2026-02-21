'use client';
import { ResponsiveSankey } from '@nivo/sankey';
import type { SankeyData } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

const COLORS: Record<string, string> = {
  Revenue: '#34c759',
  'Net Cash': '#0071e3',
  Payroll: '#0071e3',
  Infrastructure: '#af52de',
  'SaaS Tools': '#5ac8fa',
  Marketing: '#ff9f0a',
  Office: '#34c759',
  Legal: '#ff3b30',
  Other: '#aeaeb2',
};

export default function SankeyChart({ data }: { data: SankeyData }) {
  if (!data?.nodes?.length || !data?.links?.length) {
    return <div className="h-80 flex items-center justify-center text-[#aeaeb2] text-[13px] font-medium">Not enough data</div>;
  }

  const filteredLinks = data.links.filter(l => l.value > 0);
  if (!filteredLinks.length) {
    return <div className="h-80 flex items-center justify-center text-[#aeaeb2] text-[13px] font-medium">No cash flow data</div>;
  }

  const usedIds = new Set([...filteredLinks.map(l => l.source), ...filteredLinks.map(l => l.target)]);
  const filteredNodes = data.nodes.filter(n => usedIds.has(n.id));

  return (
    <div style={{ height: 320 }}>
      <ResponsiveSankey
        data={{ nodes: filteredNodes, links: filteredLinks }}
        margin={{ top: 10, right: 140, bottom: 10, left: 50 }}
        align="justify"
        colors={node => COLORS[node.id] ?? '#0071e3'}
        nodeOpacity={1}
        nodeThickness={20}
        nodeSpacing={20}
        nodeBorderWidth={0}
        nodeBorderRadius={4}
        linkOpacity={0.2}
        linkHoverOpacity={0.5}
        linkContract={2}
        enableLinkGradient
        labelPosition="outside"
        labelOrientation="horizontal"
        labelPadding={14}
        labelTextColor="#6e6e73"
        tooltip={({ node }) => (
          <div style={{
            background: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.7)',
            borderRadius: 12,
            padding: '10px 14px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{node.id}</p>
            <p style={{ fontSize: 15, fontWeight: 700, color: '#1d1d1f', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{formatCurrency(node.value)}</p>
          </div>
        )}
        theme={{
          text: { fill: '#6e6e73', fontSize: 12, fontWeight: 600 },
          tooltip: { container: { background: 'transparent', boxShadow: 'none', padding: 0 } },
        }}
      />
    </div>
  );
}
