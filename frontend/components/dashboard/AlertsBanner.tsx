'use client';
import { useState } from 'react';
import { AlertTriangle, Info, XCircle, X } from 'lucide-react';
import type { Alert } from '@/lib/types';

const config = {
  critical: {
    icon: XCircle,
    bg: 'rgba(255,59,48,0.10)',
    border: 'rgba(255,59,48,0.22)',
    text: '#cc2200',
    iconColor: '#ff3b30',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'rgba(255,159,10,0.10)',
    border: 'rgba(255,159,10,0.22)',
    text: '#b36200',
    iconColor: '#ff9f0a',
  },
  info: {
    icon: Info,
    bg: 'rgba(0,113,227,0.08)',
    border: 'rgba(0,113,227,0.20)',
    text: '#0058b8',
    iconColor: '#0071e3',
  },
};

export default function AlertsBanner({ alerts }: { alerts: Alert[] }) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const visible = alerts.filter(a => !dismissed.has(a.id));
  if (!visible.length) return null;

  return (
    <div className="space-y-2 mb-5">
      {visible.map(alert => {
        const { icon: Icon, bg, border, text, iconColor } = config[alert.severity];
        return (
          <div
            key={alert.id}
            className="flex items-center gap-3 px-4 py-3 rounded-[14px]"
            style={{
              background: bg,
              border: `1px solid ${border}`,
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)',
            }}
          >
            <Icon size={14} style={{ color: iconColor }} strokeWidth={2} />
            <span className="text-[13px] font-semibold flex-1" style={{ color: text }}>{alert.message}</span>
            <button
              onClick={() => setDismissed(prev => new Set([...prev, alert.id]))}
              className="transition-opacity opacity-40 hover:opacity-70"
              style={{ color: text }}
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
