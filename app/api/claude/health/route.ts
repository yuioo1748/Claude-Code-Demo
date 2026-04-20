import { NextResponse } from 'next/server';
import { pingClaude, isClaudeReady, DEFAULT_MODEL } from '@/lib/claude';

export const dynamic = 'force-dynamic';

/**
 * 連線健康檢查：實際呼叫 Claude API 一次（<16 output tokens）。
 * - 若沒設 ANTHROPIC_API_KEY：快速回 noKey。
 * - 若設了但 API 出錯：回具體錯誤訊息（invalid key / 429 / 5xx 等）。
 * - 成功：回模型 ID + latency。
 */
export async function GET() {
  if (!isClaudeReady()) {
    return NextResponse.json({
      ready: false,
      status: 'no_key',
      configuredModel: DEFAULT_MODEL,
      message: '尚未設定 ANTHROPIC_API_KEY，系統目前走 fallback 模式',
    });
  }
  const r = await pingClaude();
  return NextResponse.json({
    ready: r.ok,
    status: r.ok ? 'live' : 'error',
    configuredModel: DEFAULT_MODEL,
    actualModel: r.model,
    latencyMs: r.latencyMs,
    error: r.error,
    checkedAt: new Date().toISOString(),
  });
}
