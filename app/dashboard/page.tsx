import { Header } from '@/components/layout/header';
import { LiveDashboard } from '@/components/live-dashboard';
import {
  listTasks,
  listApprovals,
  listToolCalls,
  getTotalTokensUsed,
} from '@/lib/store';
import { AlertTriangle } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  const initial = {
    tasks: listTasks(),
    approvals: listApprovals(),
    toolCalls: listToolCalls().slice(-40),
    totalTokens: getTotalTokensUsed(),
    now: new Date().toISOString(),
  };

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

        <LiveDashboard initial={initial} />
      </main>
    </>
  );
}
