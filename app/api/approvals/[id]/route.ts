import { NextResponse } from 'next/server';
import { decideApproval } from '@/lib/run-engine';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { decision?: string };
  const decision = body.decision === 'reject' ? 'reject' : 'approve';
  const r = decideApproval(id, decision);
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
