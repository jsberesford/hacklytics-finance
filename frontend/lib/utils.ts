import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(n: number | undefined | null, compact = false): string {
  if (n == null) return '$—';
  if (compact && Math.abs(n) >= 1_000_000) {
    return `$${(n / 1_000_000).toFixed(1)}M`;
  }
  if (compact && Math.abs(n) >= 1_000) {
    return `$${(n / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatMonths(n: number | undefined | null): string {
  if (n == null) return '—';
  if (n >= 9999) return 'Profitable ∞';
  if (n === 0) return '0 mo';
  return `${n.toFixed(1)} mo`;
}

export function formatPct(n: number | undefined | null): string {
  if (n == null) return '—';
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
}

export function formatMonthLabel(m: string): string {
  const [year, month] = m.split('-');
  const d = new Date(parseInt(year), parseInt(month) - 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function runwayColor(months: number): string {
  if (months >= 9999) return 'text-emerald-400';
  if (months >= 12) return 'text-emerald-400';
  if (months >= 6) return 'text-amber-400';
  return 'text-red-400';
}

export function runwayBg(months: number): string {
  if (months >= 9999) return 'bg-emerald-500/10 border-emerald-500/20';
  if (months >= 12) return 'bg-emerald-500/10 border-emerald-500/20';
  if (months >= 6) return 'bg-amber-500/10 border-amber-500/20';
  return 'bg-red-500/10 border-red-500/20';
}
