'use client';

import { useEffect, useState } from 'react';
import { Database, Loader2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HealthPayload {
  ready: boolean;
  status: 'live' | 'no_key' | 'error';
  loaded?: boolean;
  rows?: { tasks: number; approvals: number; audit_logs: number };
  latencyMs?: number;
  error?: string;
}

export function SupabaseStatusBadge() {
  const [h, setH] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const r = await fetch('/api/supabase/health', { cache: 'no-store' });
        const d = (await r.json()) as HealthPayload;
        if (!cancelled) setH(d);
      } catch {
        if (!cancelled)
          setH({ ready: false, status: 'error', error: 'network' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    check();
    const t = setInterval(check, 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500">
        <Loader2 className="w-3 h-3 animate-spin" />
        檢查 Supabase…
      </div>
    );
  }
  if (!h) return null;

  const isLive = h.status === 'live';
  const isNoKey = h.status === 'no_key';
  const isError = h.status === 'error';

  return (
    <div className="space-y-1">
      <div
        className={cn(
          'flex items-center gap-2 text-[11px] font-mono px-2 py-1 rounded border',
          isLive && 'border-blue-500/50 bg-blue-500/10 text-blue-300',
          isNoKey && 'border-zinc-700 bg-zinc-900/60 text-zinc-400',
          isError && 'border-rose-500/50 bg-rose-500/10 text-rose-300',
        )}
      >
        {isLive && (
          <>
            <span className="relative flex w-2 h-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
            </span>
            <Database className="w-3 h-3" />
            <span className="flex-1 truncate">Supabase · LIVE</span>
            {h.latencyMs != null && (
              <span className="text-[10px] text-blue-400">{h.latencyMs}ms</span>
            )}
          </>
        )}
        {isNoKey && (
          <>
            <span className="w-2 h-2 rounded-full bg-zinc-500" />
            <Database className="w-3 h-3" />
            <span className="flex-1 truncate">Supabase · in-memory</span>
          </>
        )}
        {isError && (
          <>
            <AlertTriangle className="w-3 h-3" />
            <span className="flex-1 truncate">Supabase · 錯誤</span>
          </>
        )}
      </div>
      <div className="text-[10px] text-zinc-500 font-mono pl-4 leading-tight">
        {isLive && h.rows && (
          <>
            rows: tasks {h.rows.tasks} · appr {h.rows.approvals} · audit{' '}
            {h.rows.audit_logs}
          </>
        )}
        {isNoKey && <div>讀寫僅在記憶體 · restart 會重置</div>}
        {isError && h.error && (
          <div className="text-rose-400/80 truncate" title={h.error}>
            {h.error.slice(0, 50)}
          </div>
        )}
      </div>
    </div>
  );
}
