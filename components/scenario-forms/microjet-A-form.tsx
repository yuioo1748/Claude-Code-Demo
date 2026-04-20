'use client';

import { useMemo, useState } from 'react';
import { Wrench, Loader2, Play } from 'lucide-react';
import { MICROJET_ERRORS, lookupMicrojetError } from '@/lib/knowledge';
import { MicrojetAResult } from '@/components/scenario-results/microjet-A';
import { cn } from '@/lib/utils';

/**
 * microjet-A 錯誤碼診斷表單。
 * 使用者從下拉或 chip 選錯誤碼 → 前端立即顯示知識庫卡片 + 步驟，
 * 按 Run 才送 Agent 生成使用者友善版回覆。
 */
export function MicrojetAForm({ taskId }: { taskId: string }) {
  const [errorCode, setErrorCode] = useState<string>('E-043');
  const [running, setRunning] = useState(false);

  const card = useMemo(() => lookupMicrojetError(errorCode), [errorCode]);

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ microjetA: { errorCode } }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const livePreview = {
    errorCode,
    errorCard: card,
    reply: '',
  };

  const allCodes = Object.keys(MICROJET_ERRORS);

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <h3 className="text-xs font-semibold text-amber-300 tracking-wider uppercase">
              印表機錯誤碼 · 知識庫查詢
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              lookupMicrojetError · 不呼叫 LLM
            </span>
          </div>
          <button
            onClick={submit}
            disabled={running}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
              'bg-gradient-to-br from-amber-500 to-yellow-500 text-white',
              'hover:from-amber-400 hover:to-yellow-400 transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {running ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            送 Agent 產生使用者版回覆
          </button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              錯誤碼
            </span>
            <input
              type="text"
              value={errorCode}
              onChange={(e) => setErrorCode(e.target.value)}
              className="w-28 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 font-mono uppercase focus:border-amber-500/50 focus:outline-none"
              placeholder="E-043"
            />
          </label>
          <span className="text-[10px] text-zinc-500 font-mono">快選：</span>
          {allCodes.map((code) => (
            <button
              key={code}
              onClick={() => setErrorCode(code)}
              className={cn(
                'text-[11px] font-mono px-2 py-1 rounded border transition-colors',
                errorCode === code
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-amber-500/40',
              )}
            >
              {code}
              <span className="text-zinc-500 ml-1.5">
                {MICROJET_ERRORS[code].title}
              </span>
            </button>
          ))}
          {!card && (
            <span className="text-[11px] font-mono text-rose-300">
              ⚠ 知識庫找不到此錯誤碼（可嘗試 E-017/E-043/E-081）
            </span>
          )}
        </div>
      </section>

      <section>
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-2">
          即時預覽 · 知識庫查詢結果
        </div>
        <MicrojetAResult result={livePreview} />
      </section>
    </div>
  );
}
