'use client';

import { useState } from 'react';
import { RotateCcw, Loader2, AlertTriangle, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Phase = 'idle' | 'confirm' | 'resetting' | 'done';

/**
 * 重置所有任務狀態回 mock seed。
 * 避免誤點 → 兩段式：第一下變成「確認 / 取消」，第二下才真送 POST。
 * 接 Supabase 時 in-memory 會清掉，但下次 init 會從 DB 拉回（需配合
 * 單獨清 DB 才能徹底重置）。
 */
export function ResetButton({
  label = '重置狀態',
  className,
}: {
  label?: string;
  className?: string;
}) {
  const [phase, setPhase] = useState<Phase>('idle');

  const doReset = async () => {
    setPhase('resetting');
    try {
      await fetch('/api/reset', { method: 'POST' });
      setPhase('done');
      // 給一點視覺回饋，然後整頁 reload 把 store 重新 init 的結果顯示出來
      setTimeout(() => {
        if (typeof window !== 'undefined') window.location.reload();
      }, 800);
    } catch (err) {
      console.error('reset failed', err);
      setPhase('idle');
    }
  };

  if (phase === 'confirm') {
    return (
      <div className="inline-flex items-center gap-1">
        <span className="text-[11px] font-mono text-rose-300 mr-1">
          確定清空所有任務狀態？
        </span>
        <button
          onClick={doReset}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-500/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 text-[11px] font-semibold"
        >
          <Check className="w-3 h-3" />
          確定重置
        </button>
        <button
          onClick={() => setPhase('idle')}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 text-[11px]"
        >
          <X className="w-3 h-3" />
          取消
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setPhase('confirm')}
      disabled={phase === 'resetting' || phase === 'done'}
      className={cn(
        'no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-semibold transition-colors',
        'border border-rose-500/50 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20',
        (phase === 'resetting' || phase === 'done') && 'opacity-70 cursor-not-allowed',
        className,
      )}
    >
      {phase === 'idle' && (
        <>
          <RotateCcw className="w-4 h-4" />
          {label}
        </>
      )}
      {phase === 'resetting' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          重置中…
        </>
      )}
      {phase === 'done' && (
        <>
          <AlertTriangle className="w-4 h-4" />
          已重置 · 重新載入中
        </>
      )}
    </button>
  );
}
