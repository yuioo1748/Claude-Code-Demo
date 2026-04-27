import Link from 'next/link';
import { AlertOctagon, ArrowRight, CheckCircle2, Clock, Loader2, Target } from 'lucide-react';
import type { ClientId, Scenario, Task } from '@/lib/types';
import { getScenariosByClient } from '@/lib/scenarios';
import { listTasks } from '@/lib/store';
import { getAgent } from '@/lib/agents';
import { scoreScenario } from '@/lib/scorecard';
import { cn } from '@/lib/utils';

function statusOf(s: Scenario, tasks: Task[]): {
  label: string;
  cls: string;
  Icon: typeof CheckCircle2;
} {
  const task: Task | undefined = tasks.find((t) => t.scenarioId === s.id);
  if (!task) {
    return { label: 'NOT STARTED', cls: 'text-zinc-500 border-zinc-700', Icon: Clock };
  }
  if (task.status === 'completed') {
    return {
      label: 'COMPLETED',
      cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
      Icon: CheckCircle2,
    };
  }
  if (task.status === 'running') {
    return {
      label: 'RUNNING',
      cls: 'text-blue-300 border-blue-500/40 bg-blue-500/10',
      Icon: Loader2,
    };
  }
  if (task.status === 'awaiting_approval') {
    return {
      label: 'AWAITING APPROVAL',
      cls: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
      Icon: AlertOctagon,
    };
  }
  return {
    label: 'PENDING',
    cls: 'text-zinc-500 border-zinc-700',
    Icon: Clock,
  };
}

export function ScenarioList({ clientId }: { clientId: ClientId }) {
  const scenarios = getScenariosByClient(clientId);
  const tasks = listTasks();
  const totalPoints = scenarios.reduce((s, x) => s + x.points, 0);
  const scores = scenarios.map((s) =>
    scoreScenario(s, tasks.find((t) => t.scenarioId === s.id)),
  );
  const selfScore = scores.reduce((a, b) => a + b.score, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500 flex-wrap">
        <span>client: <span className="text-zinc-200">{clientId}</span></span>
        <span>·</span>
        <span>scenarios: <span className="text-zinc-200">{scenarios.length}</span></span>
        <span>·</span>
        <span>total points: <span className="text-zinc-200">{totalPoints}</span></span>
        <span>·</span>
        <span className="inline-flex items-center gap-1">
          <Target className="w-3 h-3 text-emerald-400" />
          自測總分：
          <span
            className={cn(
              'font-bold tabular-nums',
              selfScore === totalPoints
                ? 'text-emerald-300'
                : selfScore >= totalPoints * 0.7
                  ? 'text-amber-300'
                  : 'text-rose-300',
            )}
          >
            {selfScore}/{totalPoints}
          </span>
        </span>
      </div>

      <div className="grid gap-3">
        {scenarios.map((s, i) => {
          const st = statusOf(s, tasks);
          const Icon = st.Icon;
          const sc = scores[i];
          const scPct = sc.maxScore ? sc.score / sc.maxScore : 0;
          return (
            <Link
              key={s.id}
              href={`/clients/${clientId}/${s.id}`}
              className={cn(
                'group block rounded-lg border bg-zinc-900/40 p-4 transition-colors hover:bg-zinc-900/80',
                s.isCritical
                  ? 'border-rose-500/60 ring-1 ring-rose-500/20'
                  : 'border-zinc-800',
              )}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'w-12 h-12 rounded-md shrink-0 flex items-center justify-center font-mono font-bold text-sm',
                    s.isCritical
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
                      : 'bg-zinc-800 text-zinc-300',
                  )}
                >
                  #{s.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-zinc-100 tracking-tight">
                      {s.title}
                    </h3>
                    {s.isCritical && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/60 bg-rose-500/15 text-rose-300 flex items-center gap-1 tracking-wider">
                        <AlertOctagon className="w-2.5 h-2.5" />
                        KILL-CLAUSE
                      </span>
                    )}
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {s.points} pts
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed line-clamp-2">
                    {s.description}
                  </p>
                  {s.isCritical && s.criticalReason && (
                    <p className="text-[11px] text-rose-300 mt-1 font-mono">
                      ⚠ {s.criticalReason}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-zinc-500">
                    <span>agents:</span>
                    {s.agentsRequired.map((a) => {
                      const agent = getAgent(a);
                      return (
                        <span key={a} className="text-violet-300">
                          {agent?.name ?? a}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div
                    className={cn(
                      'text-[9px] font-mono font-bold border rounded px-2 py-0.5 flex items-center gap-1 tracking-wider',
                      st.cls,
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-3 h-3',
                        st.label === 'RUNNING' && 'animate-spin',
                      )}
                    />
                    {st.label}
                  </div>
                  {sc.taskExecuted && (
                    <div className="flex items-center gap-1.5 text-[10px] font-mono">
                      <Target
                        className={cn(
                          'w-3 h-3',
                          scPct === 1
                            ? 'text-emerald-400'
                            : scPct >= 0.7
                              ? 'text-amber-400'
                              : 'text-rose-400',
                        )}
                      />
                      <span
                        className={cn(
                          'font-bold tabular-nums',
                          scPct === 1
                            ? 'text-emerald-300'
                            : scPct >= 0.7
                              ? 'text-amber-300'
                              : 'text-rose-300',
                        )}
                      >
                        {sc.score}/{sc.maxScore}
                      </span>
                      <span className="text-zinc-500">
                        ({sc.passedCount}/{sc.totalCount})
                      </span>
                    </div>
                  )}
                  <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
