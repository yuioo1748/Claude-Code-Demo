import { NextResponse } from 'next/server';
import { startTaskRun } from '@/lib/run-engine';
import { listTasks } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * 一鍵啟動所有 task。後端是同步觸發 fire-and-forget background runner，
 * 實際執行由各 runXxx() 自己非同步完成（3–8 秒）。
 * UI 端用 polling /api/state 觀察進度。
 *
 * body（選填）:
 *   { taskIds?: string[] }  指定子集；不給則跑全部 10 個 task
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    taskIds?: string[];
  };
  const allTasks = listTasks();
  const targets = body.taskIds
    ? allTasks.filter((t) => body.taskIds!.includes(t.id))
    : allTasks;

  const started: string[] = [];
  const skipped: { id: string; reason: string }[] = [];

  for (const t of targets) {
    const r = startTaskRun(t.id);
    if (r.ok) started.push(t.id);
    else skipped.push({ id: t.id, reason: r.message });
  }

  return NextResponse.json({
    ok: true,
    totalTargets: targets.length,
    started: started.length,
    skipped: skipped.length,
    startedIds: started,
    skippedDetail: skipped,
  });
}
