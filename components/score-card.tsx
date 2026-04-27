import { CheckCircle2, XCircle, Target, AlertOctagon } from 'lucide-react';
import type { Scenario, Task } from '@/lib/types';
import { scoreScenario } from '@/lib/scorecard';
import { cn } from '@/lib/utils';

/**
 * 自測分數卡：顯示該 scenario 每條 passingCriteria 是否通過，以及累計
 * 得分 / 滿分。驗收前可自查還差哪幾條。
 */
export function ScoreCard({
  scenario,
  task,
}: {
  scenario: Scenario;
  task: Task | undefined;
}) {
  const result = scoreScenario(scenario, task);
  const pct = result.maxScore === 0 ? 0 : Math.round((result.score / result.maxScore) * 100);
  const allPassed = result.passedCount === result.totalCount && result.totalCount > 0;
  const anyFailed = result.totalCount > 0 && result.passedCount < result.totalCount;

  return (
    <section
      className={cn(
        'rounded-lg border',
        allPassed
          ? 'border-emerald-500/50 bg-emerald-500/5'
          : anyFailed && result.taskExecuted
            ? 'border-amber-500/50 bg-amber-500/5'
            : 'border-zinc-800 bg-zinc-900/40',
      )}
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Target className="w-3.5 h-3.5 text-emerald-400" />
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            自測分數卡
          </h3>
          {scenario.isCritical && (
            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/60 bg-rose-500/15 text-rose-300 tracking-wider">
              <AlertOctagon className="w-2.5 h-2.5" />
              KILL-CLAUSE
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-zinc-500">
            {result.passedCount} / {result.totalCount} 通過
          </span>
          <div className="flex items-center gap-2">
            <div className="w-24 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className={cn(
                  'h-full',
                  allPassed
                    ? 'bg-emerald-500'
                    : pct >= 70
                      ? 'bg-amber-500'
                      : 'bg-rose-500',
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span
              className={cn(
                'text-sm font-bold tabular-nums',
                allPassed
                  ? 'text-emerald-300'
                  : pct >= 70
                    ? 'text-amber-300'
                    : 'text-rose-300',
              )}
            >
              {result.score}/{result.maxScore}
            </span>
          </div>
        </div>
      </div>

      <ul className="divide-y divide-zinc-800/60">
        {result.criteria.map((c, i) => (
          <li
            key={i}
            className={cn(
              'flex items-start gap-2.5 px-4 py-2 text-xs',
              c.passed
                ? 'text-zinc-300'
                : result.taskExecuted
                  ? 'text-zinc-400'
                  : 'text-zinc-500',
            )}
          >
            {c.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle
                className={cn(
                  'w-3.5 h-3.5 shrink-0 mt-0.5',
                  result.taskExecuted ? 'text-rose-400' : 'text-zinc-600',
                )}
              />
            )}
            <div className="flex-1 min-w-0">
              <div>{c.label}</div>
              {c.detail && (
                <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                  {c.detail}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      {!result.taskExecuted && (
        <div className="px-4 py-2 border-t border-zinc-800 text-[11px] font-mono text-zinc-500">
          尚未執行任務 · 按上方 Run 送 Agent 跑完後即可自測
        </div>
      )}
    </section>
  );
}
