import Anthropic from '@anthropic-ai/sdk';

/**
 * Claude SDK wrapper with graceful fallback.
 * - 若 ANTHROPIC_API_KEY 存在，使用真實 API（claude-opus-4-7）。
 * - 若缺 key，回傳預寫的 fallback 文字，讓 UI 流程仍可完整 demo。
 *
 * 所有呼叫皆啟用 prompt caching（top-level cache_control）。
 * 使用 adaptive thinking（Opus 4.7 預設）。
 */

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-7';

let _client: Anthropic | null = null;
function client(): Anthropic | null {
  if (_client) return _client;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  _client = new Anthropic({ apiKey: key });
  return _client;
}

export function isClaudeReady(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export interface ClaudeCallOptions {
  system: string;
  user: string;
  maxTokens?: number;
  /** Fallback 用，若沒接 API 直接回傳這段文字 */
  fallback: string;
  /** 是否啟用 adaptive thinking（複雜任務用） */
  thinking?: boolean;
}

export interface ClaudeCallResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  usedClaude: boolean;
  cacheReadTokens?: number;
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
  try {
    const resp = await c.messages.create({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 4096,
      // Prompt caching：自動快取最後一個可快取的 block（通常是 system）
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
      usedClaude: true,
    };
  } catch (err) {
    console.error('[claude] call failed, using fallback:', err);
    return {
      text: `[Claude API error — using fallback]\n${opts.fallback}`,
      tokensIn: 0,
      tokensOut: 0,
      usedClaude: false,
    };
  }
}
