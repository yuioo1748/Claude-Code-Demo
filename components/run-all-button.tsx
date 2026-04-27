'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PlayCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Phase = 'idle' | 'starting' | 'running' | 'done';

interface TaskSnapshot {
  id: string;
  status: string;
  workflow: { status: string }[];
}

/**
 * 一鍵跑全部 10 題（或指定子集）。
 * 按下後：POST /api/run-all → 每 0.8s polling /api/state 觀察狀態。
 * 全部離開 running 就標記 done；可再按「跑一次」重新觸發。
 */
export function RunAllButton({
  label = 'Run all scenarios',
  scope,
  className,
}: {
  label?: string;
  /** 'all' = 跑全部（預設）；也可傳入 taskId 陣列做子集 */
  scope?: 'all' | string[];
  className?: string;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [total, setTotal] = useState(0);
  const [doneCount, setDoneCount] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startPolling = (targetIds: string[]) => {
    if (pollRef.current) clearInterval(pollRef.current);
    const pull = async () => {
      try {
        const r = await fetch('/api/state', { cache: 'no-store' });
        const d = (await r.json()) as { tasks: TaskSnapshot[] };
        const mine = d.tasks.filter((t) => targetIds.includes(t.id));
        const done = mine.filter(
          (t) => t.status !== 'running' && t.status !== 'pending',
        ).length;
        setDoneCount(done);
        if (done === mine.length && mine.length > 0) {
          setPhase('done');
          if (pollRef.current) clearInterval(pollRef.current);
          // 觸發 server component 重新拉資料（/scorecard 是 server-rendered，
          // 沒這行的話分數不會更新）
          router.refresh();
          setTimeout(() => setPhase('idle'), 3000);
        }
      } catch {
        /* ignore */
      }
    };
    pull();
    pollRef.current = setInterval(pull, 800);
  };

  const run = async () => {
    setPhase('starting');
    setDoneCount(0);
    try {
      const body = scope === 'all' || !scope ? {} : { taskIds: scope };
      const res = await fetch('/api/run-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = (await res.json()) as {
        startedIds: string[];
        totalTargets: number;
        started: number;
      };
      setTotal(d.totalTargets);
      setPhase('running');
      startPolling(d.startedIds);
    } catch (err) {
      console.error('run-all failed', err);
      setPhase('idle');
    }
  };

  const busy = phase === 'starting' || phase === 'running';

  return (
    <button
      onClick={run}
      disabled={busy}
      className={cn(
        'no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-semibold transition-colors',
        phase === 'done'
          ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300'
          : 'bg-gradient-to-br from-violet-500 to-blue-500 text-white hover:from-violet-400 hover:to-blue-400',
        busy && 'opacity-70 cursor-not-allowed',
        className,
      )}
    >
      {phase === 'idle' && (
        <>
          <PlayCircle className="w-4 h-4" />
          {label}
        </>
      )}
      {phase === 'starting' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          啟動中…
        </>
      )}
      {phase === 'running' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          執行中 {doneCount}/{total}
        </>
      )}
      {phase === 'done' && (
        <>
          <CheckCircle2 className="w-4 h-4" />
          全部跑完（{total} 題）
        </>
      )}
    </button>
  );
}
