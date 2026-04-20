import { NextResponse } from 'next/server';

/** Dev only：清空 store，讓下一次讀取重新由 mock seed 初始化 */
export async function POST() {
  const g = globalThis as unknown as { __lingceStore?: unknown };
  delete g.__lingceStore;
  return NextResponse.json({ ok: true, message: 'store reset' });
}
