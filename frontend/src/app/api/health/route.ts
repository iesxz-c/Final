import { NextResponse } from 'next/server';
import { llmStatus } from '@/lib/llm';

export const runtime = 'nodejs';

export function GET() {
  // Presence booleans only — never key material, never a validity probe
  // that would spend API credits.
  const s = llmStatus();
  return NextResponse.json({
    ok: true,
    llmConfigured: s.configured,
    liveEnabled: s.liveEnabled,
    model: s.model,
  });
}
