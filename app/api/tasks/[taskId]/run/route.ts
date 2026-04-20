import { NextResponse } from 'next/server';
import { startTaskRun } from '@/lib/run-engine';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ taskId: string }> },
) {
  const { taskId } = await ctx.params;
  const r = startTaskRun(taskId);
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
