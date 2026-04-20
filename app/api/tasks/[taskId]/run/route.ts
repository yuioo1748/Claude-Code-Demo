import { NextResponse } from 'next/server';
import { startTaskRun, type StartTaskOverrides } from '@/lib/run-engine';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  ctx: { params: Promise<{ taskId: string }> },
) {
  const { taskId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as {
    input?: StartTaskOverrides['microjetC'];
    addwii5?: StartTaskOverrides['addwii5'];
  };
  const overrides: StartTaskOverrides = {};
  if (body.input) overrides.microjetC = body.input;
  if (body.addwii5) overrides.addwii5 = body.addwii5;
  const hasOverrides = Object.keys(overrides).length > 0;
  const r = startTaskRun(taskId, hasOverrides ? overrides : undefined);
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
