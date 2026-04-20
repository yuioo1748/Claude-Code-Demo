import type { Agent } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  BookOpen,
  HeartPulse,
  FileText,
  Megaphone,
  ShieldCheck,
  Lock,
  Cpu,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  BookOpen,
  HeartPulse,
  FileText,
  Megaphone,
  ShieldCheck,
  Lock,
};

const STATUS_MAP: Record<
  Agent['status'],
  { label: string; dot: string; text: string; ring: string; pulse: boolean }
> = {
  working: {
    label: 'WORKING',
    dot: 'bg-blue-500',
    text: 'text-blue-400',
    ring: 'ring-blue-500/40',
    pulse: true,
  },
  waiting_approval: {
    label: 'AWAITING APPROVAL',
    dot: 'bg-amber-500',
    text: 'text-amber-400',
    ring: 'ring-amber-500/50',
    pulse: true,
  },
  idle: {
    label: 'IDLE',
    dot: 'bg-zinc-600',
    text: 'text-zinc-500',
    ring: 'ring-zinc-700/40',
    pulse: false,
  },
  blocked: {
    label: 'BLOCKED',
    dot: 'bg-rose-500',
    text: 'text-rose-400',
    ring: 'ring-rose-500/40',
    pulse: false,
  },
};

export function AgentCard({ agent }: { agent: Agent }) {
  const Icon = ICONS[agent.icon] ?? Cpu;
  const st = STATUS_MAP[agent.status];
  const isOffline = agent.system === 'offline';

  return (
    <div
      className={cn(
        'relative rounded-lg border bg-zinc-900/60 p-4 ring-1',
        'border-zinc-800 ring-transparent',
        agent.status === 'working' && 'ring-blue-500/20 border-blue-500/30',
        agent.status === 'waiting_approval' &&
          'ring-amber-500/30 border-amber-500/40 animate-pulse-soft',
        isOffline && 'border-emerald-500/50 ring-emerald-500/20',
      )}
    >
      {/* OFFLINE 徽章 */}
      {isOffline && (
        <div className="absolute -top-2 left-3 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/60 text-emerald-300 text-[9px] font-mono flex items-center gap-1 tracking-wider">
          <Lock className="w-2.5 h-2.5" />
          OFFLINE · AIR-GAPPED
        </div>
      )}

      {/* 頂部狀態燈 */}
      <div className="flex items-start justify-between mb-3">
        <div
          className={cn(
            'w-9 h-9 rounded-md flex items-center justify-center',
            `bg-${agent.color}-500/10 text-${agent.color}-400`,
          )}
          style={{
            backgroundColor: `color-mix(in srgb, var(--color-${agent.color}-500, #a855f7) 10%, transparent)`,
          }}
        >
          <Icon className="w-5 h-5" />
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'relative flex w-2 h-2 rounded-full',
              st.dot,
              st.pulse && 'animate-ping-slow',
            )}
          />
          <span
            className={cn('relative w-2 h-2 -ml-3 rounded-full', st.dot)}
            aria-hidden
          />
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-sm font-semibold text-zinc-100 tracking-tight">
          {agent.name}
        </div>
        <div className="text-[11px] text-zinc-400">{agent.role}</div>
      </div>

      <div className="mt-3 pt-3 border-t border-zinc-800 space-y-1 font-mono text-[10px] text-zinc-500">
        <div className="flex justify-between">
          <span>model</span>
          <span className="text-zinc-300">{agent.model}</span>
        </div>
        <div className="flex justify-between">
          <span>status</span>
          <span className={st.text}>{st.label}</span>
        </div>
        <div className="flex justify-between">
          <span>task</span>
          <span className="text-zinc-300 truncate max-w-[110px]">
            {agent.currentTaskId ?? '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
