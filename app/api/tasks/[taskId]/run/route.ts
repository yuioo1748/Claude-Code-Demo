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
    addwii1?: StartTaskOverrides['addwii1'];
    addwii3?: StartTaskOverrides['addwii3'];
    addwii4?: StartTaskOverrides['addwii4'];
    microjetA?: StartTaskOverrides['microjetA'];
    microjetE?: StartTaskOverrides['microjetE'];
  };
  const overrides: StartTaskOverrides = {};
  if (body.input) overrides.microjetC = body.input;
  if (body.addwii5) overrides.addwii5 = body.addwii5;
  if (body.addwii1) overrides.addwii1 = body.addwii1;
  if (body.addwii3) overrides.addwii3 = body.addwii3;
  if (body.addwii4) overrides.addwii4 = body.addwii4;
  if (body.microjetA) overrides.microjetA = body.microjetA;
  if (body.microjetE) overrides.microjetE = body.microjetE;
  const hasOverrides = Object.keys(overrides).length > 0;
  const r = startTaskRun(taskId, hasOverrides ? overrides : undefined);
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
