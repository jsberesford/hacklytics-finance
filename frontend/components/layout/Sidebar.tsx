'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Upload, FlaskConical, Waves, Bug, MessageSquare, TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const nav = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Import Data', icon: Upload },
  { href: '/sandbox', label: 'Scenario Lab', icon: FlaskConical },
  { href: '/cashflow', label: 'Cash Flow', icon: Waves },
  { href: '/leaks', label: 'Leak Finder', icon: Bug },
  { href: '/ask', label: 'Ask AI', icon: MessageSquare },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-60 flex flex-col z-40"
      style={{
        background: 'rgba(255,255,255,0.45)',
        backdropFilter: 'saturate(200%) blur(28px)',
        WebkitBackdropFilter: 'saturate(200%) blur(28px)',
        borderRight: '1px solid rgba(255,255,255,0.55)',
        boxShadow: '4px 0 24px rgba(0,0,0,0.06), inset -1px 0 0 rgba(255,255,255,0.4)',
      }}
    >
      {/* Logo */}
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-[10px] flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #0071e3 0%, #42a5f5 100%)',
              boxShadow: '0 2px 8px rgba(0,113,227,0.35), inset 0 1px 0 rgba(255,255,255,0.3)',
            }}
          >
            <TrendingUp size={15} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-[15px] font-semibold text-[#1d1d1f] tracking-tight leading-none">Runway</div>
            <div className="text-[11px] text-[#aeaeb2] mt-0.5 leading-none font-medium">Finance Dashboard</div>
          </div>
        </div>
      </div>

      <div className="mx-4 h-px" style={{ background: 'rgba(0,0,0,0.06)' }} />

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-medium transition-all duration-150',
                active ? 'text-[#0071e3]' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              )}
              style={active ? {
                background: 'rgba(0,113,227,0.10)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                border: '1px solid rgba(0,113,227,0.20)',
                boxShadow: '0 1px 4px rgba(0,113,227,0.10), inset 0 1px 0 rgba(255,255,255,0.5)',
              } : {
                border: '1px solid transparent',
              }}
            >
              <Icon size={15} strokeWidth={active ? 2.5 : 2} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-4 h-px" style={{ background: 'rgba(0,0,0,0.06)' }} />
      <div className="px-5 py-4">
        <div className="text-[11px] text-[#aeaeb2] font-medium">Hacklytics 2026</div>
      </div>
    </aside>
  );
}
