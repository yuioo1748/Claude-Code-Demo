import Anthropic from '@anthropic-ai/sdk';

/**
 * Claude SDK wrapper with graceful fallback.
 * - 若 ANTHROPIC_API_KEY 存在，使用真實 API。
 * - 若缺 key，回傳預寫 fallback，讓 UI 流程仍可完整 demo。
 *
 * 預設：claude-opus-4-7 + adaptive thinking（傳入 thinking:true 啟用）
 *       + prompt caching（top-level cache_control auto-place）。
 */

export const DEFAULT_MODEL =
  process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-7';

let _client: Anthropic | null = null;
function client(): Anthropic | null {
  if (_client) return _client;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  _client = new Anthropic({ apiKey: key });
  return _client;
}

export function isClaudeReady(): boolean {
  const key = process.env.ANTHROPIC_API_KEY;
  return typeof key === 'string' && key.startsWith('sk-');
}

export interface ClaudeCallOptions {
  system: string;
  user: string;
  maxTokens?: number;
  /** Fallback 用，若沒接 API 直接回傳這段文字 */
  fallback: string;
  /** 複雜任務用 adaptive thinking（Opus 4.7 唯一支援模式） */
  thinking?: boolean;
  /** 覆寫模型（例：microjet-C 想用 Sonnet 4.6 省錢） */
  model?: string;
}

export interface ClaudeCallResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  usedClaude: boolean;
  cacheReadTokens?: number;
  cacheCreateTokens?: number;
  model?: string;
  latencyMs?: number;
  error?: string;
}

/**
 * 單輪文字生成。預設用 prompt caching 快取 system prompt。
 */
export async function claudeGenerate(
  opts: ClaudeCallOptions,
): Promise<ClaudeCallResult> {
  const c = client();
  if (!c) {
    return {
      text: opts.fallback,
      tokensIn: 0,
      tokensOut: Math.round(opts.fallback.length / 4),
      usedClaude: false,
    };
  }
  const t0 = Date.now();
  try {
    const resp = await c.messages.create({
      model: opts.model ?? DEFAULT_MODEL,
      max_tokens: opts.maxTokens ?? 4096,
      // top-level auto-cache：快取最後一個可快取的 block（這裡是 system）
      cache_control: { type: 'ephemeral' },
      ...(opts.thinking ? { thinking: { type: 'adaptive' } } : {}),
      system: [{ type: 'text', text: opts.system }],
      messages: [{ role: 'user', content: opts.user }],
    });
    const text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n');
    return {
      text,
      tokensIn: resp.usage.input_tokens,
      tokensOut: resp.usage.output_tokens,
      cacheReadTokens: resp.usage.cache_read_input_tokens ?? 0,
      cacheCreateTokens: resp.usage.cache_creation_input_tokens ?? 0,
      model: resp.model,
      latencyMs: Date.now() - t0,
      usedClaude: true,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[claude] call failed, using fallback:', msg);
    return {
      text: `[Claude API error — using fallback]\n${opts.fallback}`,
      tokensIn: 0,
      tokensOut: 0,
      usedClaude: false,
      latencyMs: Date.now() - t0,
      error: msg,
    };
  }
}

/**
 * 輕量 ping：用 1-token 生成測試連線與延遲，不計費太多。
 */
export async function pingClaude(): Promise<{
  ok: boolean;
  model?: string;
  latencyMs?: number;
  error?: string;
}> {
  const c = client();
  if (!c) return { ok: false, error: 'no ANTHROPIC_API_KEY' };
  const t0 = Date.now();
  try {
    const resp = await c.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 16,
      messages: [{ role: 'user', content: 'pong' }],
    });
    return {
      ok: true,
      model: resp.model,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg, latencyMs: Date.now() - t0 };
  }
}
