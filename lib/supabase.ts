/**
 * Supabase client 預留位。實際接上時使用 @supabase/supabase-js。
 *
 * 使用方法（未來）：
 *   const supabase = createClient(url, anonKey);
 */

type SupabaseClient = {
  from: (table: string) => unknown;
} | null;

export function getSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    // 尚未設定，回傳 null，呼叫端請 fallback 到 mock data
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _placeholder = { url, key };
  return null;
}
