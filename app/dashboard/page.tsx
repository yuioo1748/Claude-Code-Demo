import { Header } from '@/components/layout/header';
import { AgentGrid } from '@/components/agent-grid';
import { TaskTimeline } from '@/components/task-timeline';
import { ApprovalPanel } from '@/components/approval-panel';
import { ToolCallLog } from '@/components/tool-call-log';
import { CostMeter } from '@/components/cost-meter';
import {
  listTasks,
  listApprovals,
  listToolCalls,
} from '@/lib/store';
import { AlertTriangle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  const tasks = listTasks();
  const approvals = listApprovals();
  const toolCalls = listToolCalls();
  return (
    <>
      <Header
        title="AI Agent 監管中心 · Mission Control"
        subtitle="multi-agent orchestration · addwii × microjet · human-in-the-loop"
      />
      <main className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* 必死條款警示列 */}
        <div className="rounded-md border border-rose-500/40 bg-rose-500/5 px-4 py-2.5 flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <div className="flex-1">
            <div className="text-[11px] font-mono text-rose-300 font-semibold tracking-wider uppercase">
              Kill-Clause Monitor · 三條必死條款生效中
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              ① addwii #5 PII 零外洩 &nbsp;|&nbsp; ② microjet C 數字 100% 正確 &nbsp;|&nbsp; ③ addwii 每題需附 Agent 工作流截圖
            </div>
          </div>
          <div className="text-[10px] font-mono text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded bg-rose-500/10">
            ARMED
          </div>
        </div>

        {/* Agent 網格 */}
        <AgentGrid />

        {/* 任務流 + 核准佇列 */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-[480px]">
          <div className="lg:col-span-3 min-h-[420px]">
            <TaskTimeline tasks={tasks} />
          </div>
          <div className="lg:col-span-2 min-h-[420px]">
            <ApprovalPanel approvals={approvals} compact />
          </div>
        </div>

        {/* Tool-call log + cost meter */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-[320px]">
          <div className="lg:col-span-3 min-h-[320px]">
            <ToolCallLog calls={toolCalls.slice(-40)} />
          </div>
          <div className="lg:col-span-1">
            <CostMeter />
          </div>
        </div>
      </main>
    </>
  );
}
