'use client';

import { useState, useTransition } from 'react';
import type { ApprovalRequest } from '@/lib/types';
import { AlertTriangle, Check, X, ShieldAlert, Loader2 } from 'lucide-react';
import { cn, fmtTime } from '@/lib/utils';

const RISK_STYLE = {
  critical: {
    border: 'border-rose-500/60',
    bg: 'bg-rose-500/5',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
    label: 'CRITICAL',
    Icon: ShieldAlert,
  },
  high: {
    border: 'border-amber-500/50',
    bg: 'bg-amber-500/5',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    label: 'HIGH',
    Icon: AlertTriangle,
  },
  medium: {
    border: 'border-yellow-500/40',
    bg: 'bg-yellow-500/5',
    badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    label: 'MEDIUM',
    Icon: AlertTriangle,
  },
  low: {
    border: 'border-zinc-700',
    bg: 'bg-zinc-900/30',
    badge: 'bg-zinc-800 text-zinc-400 border-zinc-700',
    label: 'LOW',
    Icon: AlertTriangle,
  },
} as const;

function ApprovalCard({
  a,
  onDecide,
  pending,
}: {
  a: ApprovalRequest;
  onDecide: (id: string, decision: 'approve' | 'reject') => void;
  pending: boolean;
}) {
  const s = RISK_STYLE[a.risk];
  const Icon = s.Icon;
  return (
    <div className={cn('rounded-md border p-3', s.border, s.bg)}>
      <div className="flex items-center justify-between mb-1">
        <div
          className={cn(
            'text-[9px] font-mono font-bold border rounded px-1.5 py-0.5 flex items-center gap-1 tracking-wider',
            s.badge,
          )}
        >
          <Icon className="w-3 h-3" />
          {s.label}
        </div>
        <div className="text-[10px] font-mono text-zinc-500">
          {fmtTime(a.createdAt)}
        </div>
      </div>
      <div className="text-[11px] font-mono text-zinc-500">
        {a.clientId} · {a.scenarioId}
      </div>
      <div className="text-sm text-zinc-100 mt-1 font-medium leading-snug">
        {a.action}
      </div>
      <div className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed whitespace-pre-wrap">
        {a.reason}
      </div>
      <div className="flex gap-2 mt-3">
        <button
          disabled={pending}
          onClick={() => onDecide(a.id, 'approve')}
          className="flex-1 flex items-center justify-center gap-1 text-xs px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors font-medium disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5" />
          )}
          Approve
        </button>
        <button
          disabled={pending}
          onClick={() => onDecide(a.id, 'reject')}
          className="flex-1 flex items-center justify-center gap-1 text-xs px-3 py-1.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-colors font-medium disabled:opacity-50"
        >
          <X className="w-3.5 h-3.5" />
          Reject
        </button>
      </div>
    </div>
  );
}

export function ApprovalPanel({
  approvals,
  compact = false,
}: {
  approvals: ApprovalRequest[];
  compact?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [decidedIds, setDecidedIds] = useState<Set<string>>(new Set());

  const handleDecide = (id: string, decision: 'approve' | 'reject') => {
    setDecidedIds((prev) => new Set(prev).add(id));
    startTransition(async () => {
      try {
        await fetch(`/api/approvals/${id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision }),
        });
        // 觸發整頁 refresh，讓 server component 重新拿資料
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      } catch (err) {
        console.error('decide failed', err);
        setDecidedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    });
  };

  const visible = approvals.filter((a) => !decidedIds.has(a.id));

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
        <div>
          <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            核准佇列 · Approval Gate
          </h2>
          <div className="text-[10px] text-zinc-500 font-mono">
            human-in-the-loop required
          </div>
        </div>
        <span className="text-[10px] font-mono text-rose-400 border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 rounded">
          {visible.length} pending
        </span>
      </div>
      <div
        className={cn(
          'flex-1 overflow-y-auto p-3 space-y-2',
          compact && 'max-h-[420px]',
        )}
      >
        {visible.length === 0 && (
          <div className="text-xs text-zinc-500 font-mono text-center py-6">
            沒有待核准項目
          </div>
        )}
        {visible.map((a) => (
          <ApprovalCard
            key={a.id}
            a={a}
            onDecide={handleDecide}
            pending={isPending}
          />
        ))}
      </div>
    </section>
  );
}
