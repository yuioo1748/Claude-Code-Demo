/**
 * Supabase client + 設定檢測。
 * 沒設 env 時回傳 null，呼叫端自動 fallback 到 in-memory。
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    typeof url === 'string' &&
    url.startsWith('http') &&
    typeof key === 'string' &&
    key.length > 20
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (_client) return _client;
  if (!isSupabaseConfigured()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  _client = createClient(url, key, {
    auth: { persistSession: false },
    global: { headers: { 'x-app': 'lingce-web' } },
  });
  return _client;
}

/**
 * 連線健康檢查：對 tasks 表做一次 SELECT count。
 * 回: { ok, rows, latencyMs, error? }
 */
export async function pingSupabase(): Promise<{
  ok: boolean;
  rows?: { tasks: number; approvals: number; audit_logs: number };
  latencyMs?: number;
  error?: string;
}> {
  const c = getSupabaseClient();
  if (!c) return { ok: false, error: 'no credentials' };
  const t0 = Date.now();
  try {
    const [tasks, approvals, auditLogs] = await Promise.all([
      c.from('tasks').select('*', { count: 'exact', head: true }),
      c.from('approvals').select('*', { count: 'exact', head: true }),
      c.from('audit_logs').select('*', { count: 'exact', head: true }),
    ]);
    if (tasks.error) throw tasks.error;
    if (approvals.error) throw approvals.error;
    if (auditLogs.error) throw auditLogs.error;
    return {
      ok: true,
      rows: {
        tasks: tasks.count ?? 0,
        approvals: approvals.count ?? 0,
        audit_logs: auditLogs.count ?? 0,
      },
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      latencyMs: Date.now() - t0,
    };
  }
}
