import { NextResponse } from 'next/server';
import { deterministicSummary, retrieveLexical } from '@/lib/retrieval';
import { generateGroundedAnswer, validateCitations } from '@/lib/llm';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const question = (body as { question?: unknown })?.question;
  if (typeof question !== 'string' || !question.trim()) {
    return NextResponse.json({ ok: false, error: 'A non-empty question is required.' }, { status: 400 });
  }
  if (question.length > 2000) {
    return NextResponse.json({ ok: false, error: 'Question too long (max 2000 characters).' }, { status: 413 });
  }

  const hits = retrieveLexical(question, 12);
  const allowed = new Set(hits.map((h) => h.evidence_id));

  try {
    const live = await generateGroundedAnswer(question, hits);
    if (live) {
      if (!validateCitations(live.answer, live.citations, allowed)) {
        return NextResponse.json(
          {
            ok: false,
            mode: 'live',
            error: 'Live answer rejected: it cited evidence outside the retrieved set.',
            hits,
          },
          { status: 422 },
        );
      }
      return NextResponse.json({
        ok: true,
        mode: 'live',
        answer: live.answer,
        citations: live.citations,
        hits,
      });
    }
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'live',
        error: err instanceof Error ? err.message : 'Live generation failed.',
        hits,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    mode: 'demo',
    message: 'Live LLM not configured on the server — showing deterministic retrieval only.',
    answer: deterministicSummary(hits),
    citations: hits.map((h) => h.evidence_id),
    hits,
  });
}
