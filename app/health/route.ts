import { NextResponse } from 'next/server';
import { configuredProviders } from '@/lib/ai-providers';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'paraconnect',
    ai: configuredProviders().length ? 'live' : 'built-in',
    time: new Date().toISOString(),
  });
}
