import { NextResponse } from 'next/server';
import { isSupabaseConfigured, pingSupabase } from '@/lib/supabase';
import { isSupabaseLoaded } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ready: false,
      status: 'no_key',
      message:
        '尚未設定 NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY，系統只用 in-memory',
    });
  }
  const r = await pingSupabase();
  return NextResponse.json({
    ready: r.ok,
    status: r.ok ? 'live' : 'error',
    loaded: isSupabaseLoaded(),
    rows: r.rows,
    latencyMs: r.latencyMs,
    error: r.error,
    checkedAt: new Date().toISOString(),
  });
}
