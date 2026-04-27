import Link from 'next/link';
import { Target, ArrowRight, AlertOctagon } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { ExportPdfButton } from '@/components/export-pdf-button';
import { RunAllButton } from '@/components/run-all-button';
import { ResetButton } from '@/components/reset-button';
import { SCENARIOS } from '@/lib/scenarios';
import { listTasks } from '@/lib/store';
import { scoreScenario } from '@/lib/scorecard';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default function ScorecardPage() {
  const tasks = listTasks();

  const byClient = {
    addwii: SCENARIOS.filter((s) => s.clientId === 'addwii').sort(
      (a, b) => a.number - b.number,
    ),
    microjet: SCENARIOS.filter((s) => s.clientId === 'microjet').sort(
      (a, b) => a.number - b.number,
    ),
  };

  const scoresA = byClient.addwii.map((s) =>
    scoreScenario(s, tasks.find((t) => t.scenarioId === s.id)),
  );
  const scoresM = byClient.microjet.map((s) =>
    scoreScenario(s, tasks.find((t) => t.scenarioId === s.id)),
  );
  const sum = (arr: { score: number }[]) => arr.reduce((a, b) => a + b.score, 0);
  const max = (arr: { maxScore: number }[]) => arr.reduce((a, b) => a + b.maxScore, 0);

  const totalScore = sum(scoresA) + sum(scoresM);
  const totalMax = max(scoresA) + max(scoresM);

  return (
    <>
      <Header
        title="自測分數卡 · Kill-Clause Self-Check"
        subtitle={`addwii + microjet · 總分 ${totalScore} / ${totalMax}`}
      />
      <main className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <RunAllButton label="一鍵跑全部 10 題" />
            <ResetButton label="重置狀態" />
          </div>
          <ExportPdfButton label="匯出分數卡 PDF" variant="primary" />
        </div>

        <div
          data-role="print-only-header"
          className="border border-zinc-700 rounded-md px-4 py-3"
        >
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            凌策 · AI Agent 監管中心 · 自測分數卡
          </div>
          <div className="text-base font-bold text-zinc-100 mt-1">
            addwii + microjet · Kill-Clause Self-Check
          </div>
          <div className="text-[11px] font-mono text-zinc-400 mt-1">
            產出時間：{new Date().toLocaleString('zh-TW')}
          </div>
        </div>

        <TotalHero
          score={totalScore}
          maxScore={totalMax}
          parts={[
            { label: 'addwii', score: sum(scoresA), maxScore: max(scoresA) },
            { label: 'microjet', score: sum(scoresM), maxScore: max(scoresM) },
          ]}
        />

        <ClientSection
          clientId="addwii"
          label="addwii（家用空氣清淨機）"
          scenarios={byClient.addwii}
          scores={scoresA}
        />
        <ClientSection
          clientId="microjet"
          label="microjet（印表機 / B2B）"
          scenarios={byClient.microjet}
          scores={scoresM}
        />
      </main>
    </>
  );
}

function TotalHero({
  score,
  maxScore,
  parts,
}: {
  score: number;
  maxScore: number;
  parts: { label: string; score: number; maxScore: number }[];
}) {
  const pct = maxScore ? Math.round((score / maxScore) * 100) : 0;
  const allPass = score === maxScore;
  return (
    <section
      className={cn(
        'rounded-xl border p-6',
        allPass
          ? 'border-emerald-500/50 bg-gradient-to-br from-emerald-500/10 to-zinc-900/50'
          : pct >= 70
            ? 'border-amber-500/50 bg-gradient-to-br from-amber-500/10 to-zinc-900/50'
            : 'border-rose-500/40 bg-gradient-to-br from-rose-500/5 to-zinc-900/50',
      )}
    >
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-emerald-300">
            <Target className="w-3 h-3" />
            自測總分
          </div>
          <div className="text-4xl font-bold text-zinc-100 font-mono tabular-nums">
            {score}
            <span className="text-zinc-500 text-2xl"> / {maxScore}</span>
          </div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">
            兩家客戶合計 · 依 passingCriteria 自動檢查
          </div>
        </div>
        <div className="flex-1 max-w-md min-w-[280px] space-y-2">
          {parts.map((p) => {
            const pp = p.maxScore ? (p.score / p.maxScore) * 100 : 0;
            return (
              <div key={p.label}>
                <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                  <span>{p.label}</span>
                  <span className="text-zinc-200 font-bold tabular-nums">
                    {p.score} / {p.maxScore}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800 overflow-hidden mt-1">
                  <div
                    className={cn(
                      'h-full',
                      pp === 100
                        ? 'bg-emerald-500'
                        : pp >= 70
                          ? 'bg-amber-500'
                          : 'bg-rose-500',
                    )}
                    style={{ width: `${pp}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ClientSection({
  clientId,
  label,
  scenarios,
  scores,
}: {
  clientId: 'addwii' | 'microjet';
  label: string;
  scenarios: ReturnType<typeof getScenariosPlaceholder>;
  scores: ReturnType<typeof scoreScenario>[];
}) {
  const totalScore = scores.reduce((a, b) => a + b.score, 0);
  const totalMax = scores.reduce((a, b) => a + b.maxScore, 0);
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-zinc-200">{label}</h2>
        <Link
          href={`/clients/${clientId}`}
          className="text-[11px] font-mono text-zinc-500 hover:text-zinc-300 inline-flex items-center gap-1"
        >
          開啟客戶頁
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-2">
        {scenarios.map((s, i) => {
          const sc = scores[i];
          const scPct = sc.maxScore ? sc.score / sc.maxScore : 0;
          const allPassed = sc.passedCount === sc.totalCount && sc.totalCount > 0;
          return (
            <Link
              key={s.id}
              href={`/clients/${clientId}/${s.id}`}
              className={cn(
                'block rounded-md border bg-zinc-900/40 px-4 py-3 hover:bg-zinc-900/80 transition-colors',
                s.isCritical ? 'border-rose-500/50' : 'border-zinc-800',
              )}
            >
              <div className="flex items-center gap-3 flex-wrap">
                <div className="w-8 h-8 rounded-md bg-zinc-800 text-zinc-300 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                  #{s.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-zinc-100 font-medium">
                      {s.title}
                    </span>
                    {s.isCritical && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/60 bg-rose-500/15 text-rose-300 tracking-wider">
                        <AlertOctagon className="w-2.5 h-2.5" />
                        KILL-CLAUSE
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] font-mono text-zinc-500">
                    {sc.passedCount}/{sc.totalCount} 條
                  </span>
                  <div className="w-24 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={cn(
                        'h-full',
                        allPassed
                          ? 'bg-emerald-500'
                          : scPct >= 0.7
                            ? 'bg-amber-500'
                            : 'bg-rose-500',
                      )}
                      style={{ width: `${scPct * 100}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-sm font-mono font-bold tabular-nums w-20 text-right',
                      allPassed
                        ? 'text-emerald-300'
                        : scPct >= 0.7
                          ? 'text-amber-300'
                          : 'text-rose-300',
                    )}
                  >
                    {sc.score} / {sc.maxScore}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-2 text-[11px] font-mono text-zinc-500 text-right">
        {label} 小計：
        <span className="text-zinc-200 font-bold ml-1 tabular-nums">
          {totalScore} / {totalMax}
        </span>
      </div>
    </section>
  );
}

// TS helper：避免重複 import Scenario type
function getScenariosPlaceholder() {
  return SCENARIOS;
}
