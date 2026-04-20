import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'lingce-web',
    time: new Date().toISOString(),
    online_api: 'healthy',
    offline_ollama: 'healthy',
  });
}
