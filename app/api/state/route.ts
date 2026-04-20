import { NextResponse } from 'next/server';
import {
  listApprovals,
  listAuditLogs,
  listTasks,
  listToolCalls,
  getTotalTokensUsed,
} from '@/lib/store';
import { isClaudeReady } from '@/lib/claude';

export const dynamic = 'force-dynamic';

/**
 * 一站式 state 端點：UI 輪詢這支取得即時狀態。
 * query: ?taskId=xxx 會額外回傳該 task 完整明細（含 toolCalls）。
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const taskId = searchParams.get('taskId');

  const tasks = listTasks();
  const approvals = listApprovals();
  const auditLogs = listAuditLogs()
    .slice(-30)
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
  const toolCalls = taskId ? listToolCalls(taskId) : listToolCalls().slice(-40);

  const task = taskId ? tasks.find((t) => t.id === taskId) : null;

  return NextResponse.json({
    now: new Date().toISOString(),
    claudeReady: isClaudeReady(),
    tasks,
    task,
    approvals,
    auditLogs,
    toolCalls,
    totalTokens: getTotalTokensUsed(),
  });
}
