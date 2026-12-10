import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export function GET() {
  // Presence booleans only — never key material, never a validity probe
  // that would spend API credits.
  return NextResponse.json({
    ok: true,
    llmConfigured: Boolean(process.env.MODEL_API_KEY),
    liveEnabled: process.env.AEGIS_LIVE_LLM === 'true',
    model: process.env.CCTV_LLM_MODEL || 'muse-spark-1.3-contributor',
  });
}
