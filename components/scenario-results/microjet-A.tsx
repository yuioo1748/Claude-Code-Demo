import { Wrench, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ErrorCard {
  code: string;
  title: string;
  cause: string;
  steps: string[];
  needsService: boolean;
}

interface MicrojetAResult {
  errorCode?: string;
  errorCard?: ErrorCard;
  reply?: string;
}

export function MicrojetAResult({ result }: { result: MicrojetAResult }) {
  const err = result.errorCard;
  const code = result.errorCode ?? err?.code ?? '—';

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section
        className={cn(
          'rounded-lg border p-5 bg-gradient-to-br',
          err
            ? 'border-amber-500/40 from-amber-500/10 via-zinc-900/50 to-zinc-900/50'
            : 'border-rose-500/40 from-rose-500/10 via-zinc-900/50 to-zinc-900/50',
        )}
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'w-14 h-14 rounded-lg border flex items-center justify-center shrink-0',
              err
                ? 'bg-amber-500/20 border-amber-500/50'
                : 'bg-rose-500/20 border-rose-500/50',
            )}
          >
            <Wrench className={cn('w-7 h-7', err ? 'text-amber-300' : 'text-rose-300')} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-amber-300">
              <AlertCircle className="w-3 h-3" />
              印表機錯誤碼診斷
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              MJ-3200 · 面板顯示
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-zinc-100 font-mono">
                {code}
              </span>
              {err && (
                <span className="text-base text-zinc-300">{err.title}</span>
              )}
            </div>
            {err && (
              <div className="text-xs text-zinc-400 mt-1">
                可能原因：{err.cause}
              </div>
            )}
          </div>
          {err?.needsService && (
            <span className="text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/50 px-2 py-0.5 rounded">
              建議送修
            </span>
          )}
        </div>
      </section>

      {/* 排除步驟 */}
      {err && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              排除步驟 · {err.steps.length} 步
            </h3>
          </div>
          <div className="p-4 space-y-2">
            {err.steps.map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-3 text-xs text-zinc-200"
              >
                <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/50 flex items-center justify-center shrink-0 text-[11px] font-mono font-bold text-amber-300">
                  {i + 1}
                </div>
                <div className="pt-0.5 leading-relaxed">{step}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Agent 完整回覆 */}
      {result.reply && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800">
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              Agent 回覆（使用者友善版）
            </h3>
          </div>
          <div className="p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {result.reply}
          </div>
        </section>
      )}
    </div>
  );
}
