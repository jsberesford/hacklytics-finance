import { cn } from '@/lib/utils';

export default function Card({
  children,
  className,
  padding = true,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <div className={cn('glass-card', padding ? 'p-5' : '', className)}>
      {children}
    </div>
  );
}
