import Link from 'next/link';
import { ArrowLeft, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { TaskLivePanel } from '@/components/task-live-panel';
import { ScoreCard } from '@/components/score-card';
import { ExportPdfButton } from '@/components/export-pdf-button';
import type { ClientId, Scenario } from '@/lib/types';
import { MOCK_TASKS } from '@/lib/mock-data';
import { listTasks } from '@/lib/store';
import { getAgent } from '@/lib/agents';

export function TaskDetail({
  scenario,
  clientLabel,
}: {
  scenario: Scenario;
  clientLabel: string;
}) {
  const clientId: ClientId = scenario.clientId;
  const task = MOCK_TASKS.find((t) => t.scenarioId === scenario.id);

  return (
    <>
      <Header
        title={`${clientLabel} · #${scenario.number} ${scenario.title}`}
        subtitle={`scenario:${scenario.id} · ${scenario.points} pts`}
      />
      <main className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href={`/clients/${clientId}`}
            className="no-print inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 返回 {clientLabel} 總覽
          </Link>
          <ExportPdfButton label="匯出驗收 PDF" variant="primary" />
        </div>

        {/* 列印時頂部顯示的文件 header */}
        <div
          data-role="print-only-header"
          className="border border-zinc-700 rounded-md px-4 py-3"
        >
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            凌策 · AI Agent 監管中心 · 驗收報告
          </div>
          <div className="text-base font-bold text-zinc-100 mt-1">
            {clientLabel} · #{scenario.number} {scenario.title}
          </div>
          <div className="text-[11px] font-mono text-zinc-400 mt-1">
            scenario: {scenario.id} · {scenario.points} pts ·{' '}
            {new Date().toLocaleString('zh-TW')}
          </div>
        </div>

        {scenario.isCritical && (
          <div className="rounded-md border border-rose-500/50 bg-rose-500/5 p-3 flex items-start gap-3">
            <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-mono font-bold text-rose-300 tracking-wider">
                KILL-CLAUSE · {scenario.criticalReason}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                此題任一失誤即整場取消資格，請確保 workflow 全程監管。
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
              <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-2">
                驗收題目
              </h2>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {scenario.testQuestion}
              </p>
              <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                {scenario.description}
              </p>
            </section>

            {task && <TaskLivePanel taskId={task.id} />}
          </div>

          <div className="space-y-3">
            <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
              <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-2">
                通過標準（總覽）
              </h2>
              <p className="text-[10px] font-mono text-zinc-500 mb-2">
                跑完後下方會出現即時分數卡
              </p>
              <ul className="space-y-1.5">
                {scenario.passingCriteria.map((c, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs text-zinc-300"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
              <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-2">
                指派 Agents
              </h2>
              <div className="space-y-1.5">
                {scenario.agentsRequired.map((id) => {
                  const a = getAgent(id);
                  return (
                    <div
                      key={id}
                      className="text-xs flex items-center justify-between px-2 py-1.5 rounded bg-zinc-800/40 border border-zinc-800"
                    >
                      <span className="text-zinc-200">{a?.name ?? id}</span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {a?.model}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
