import { cn } from '@/lib/utils';

type Variant = 'green' | 'red' | 'amber' | 'blue' | 'gray' | 'purple';

const tints: Record<Variant, { bg: string; text: string; border: string }> = {
  green:  { bg: 'rgba(52,199,89,0.12)',   text: '#1a7f37', border: 'rgba(52,199,89,0.25)' },
  red:    { bg: 'rgba(255,59,48,0.10)',   text: '#cc2200', border: 'rgba(255,59,48,0.22)' },
  amber:  { bg: 'rgba(255,159,10,0.12)',  text: '#b36200', border: 'rgba(255,159,10,0.25)' },
  blue:   { bg: 'rgba(0,113,227,0.10)',   text: '#0058b8', border: 'rgba(0,113,227,0.22)' },
  gray:   { bg: 'rgba(255,255,255,0.55)', text: '#6e6e73', border: 'rgba(255,255,255,0.65)' },
  purple: { bg: 'rgba(175,82,222,0.10)',  text: '#8b3db8', border: 'rgba(175,82,222,0.22)' },
};

export default function Badge({
  children,
  variant = 'gray',
  className,
}: {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}) {
  const t = tints[variant];
  return (
    <span
      className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold', className)}
      style={{
        background: t.bg,
        color: t.text,
        border: `1px solid ${t.border}`,
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)',
      }}
    >
      {children}
    </span>
  );
}
