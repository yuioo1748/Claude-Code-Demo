import { NextResponse } from 'next/server';

/**
 * 預留端點：未來接 Claude Agent SDK
 * body: { taskId: string, scenarioId: string, input: string }
 * 會回傳 workflow 執行結果與 tool call 紀錄。
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    message: 'agent run endpoint stub — wire up Claude Agent SDK here',
    received: body,
    now: new Date().toISOString(),
  });
}
