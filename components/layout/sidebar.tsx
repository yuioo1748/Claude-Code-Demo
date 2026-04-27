import Link from 'next/link';
import {
  LayoutDashboard,
  Building2,
  Shield,
  FileCheck2,
  ScrollText,
  Lock,
  Activity,
  Cpu,
  Target,
} from 'lucide-react';
import { SYSTEM_STATUS } from '@/lib/mock-data';
import { ColdHotIndicator } from '@/components/cold-hot-indicator';
import { ClaudeStatusBadge } from '@/components/claude-status-badge';
import { SupabaseStatusBadge } from '@/components/supabase-status-badge';

const NAV = [
  { href: '/dashboard', label: '主控台', icon: LayoutDashboard },
  { href: '/clients/addwii', label: 'addwii（5 題）', icon: Building2 },
  { href: '/clients/microjet', label: 'microjet（5 場景）', icon: Building2 },
  { href: '/scorecard', label: '自測分數卡', icon: Target },
  { href: '/approvals', label: '核准中心', icon: FileCheck2, badge: 'critical' },
  { href: '/audit', label: '稽核日誌', icon: ScrollText },
  { href: '/security', label: '離線資安模組', icon: Shield },
];

export function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 flex flex-col">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100 tracking-tight">
              凌策 · AI Control
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">
              v0.1 · multi-agent ops
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3 px-3 py-2 rounded-md text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-colors"
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge === 'critical' && (
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40">
                  2
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* 系統狀態底部 */}
      <div className="border-t border-zinc-800 p-4 space-y-3">
        <ClaudeStatusBadge />
        <SupabaseStatusBadge />
        <ColdHotIndicator />
        <div className="pt-3 border-t border-zinc-800/60 space-y-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3 h-3" />
              Tokens 總用量
            </span>
            <span className="text-zinc-300">
              {SYSTEM_STATUS.totalTokens.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              離線省下
            </span>
            <span className="text-emerald-400">
              ${SYSTEM_STATUS.offlineSaved.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-zinc-500">
            <span>預估成本</span>
            <span className="text-zinc-300">
              ${SYSTEM_STATUS.estimatedCost.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
