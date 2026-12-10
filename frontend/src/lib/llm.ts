import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { EvidenceHit } from './retrieval';

/**
 * Server-only live generation. The API key is read here and ONLY here;
 * nothing with NEXT_PUBLIC_ prefix is ever used. Resolution order:
 * MODEL_API_KEY env var, then the repo-root ../.env (monorepo demo),
 * then frontend/.env.local is handled by Next itself via process.env.
 * Live mode defaults ON when a key is configured; set
 * AEGIS_LIVE_LLM=false to force demo mode. Returns null (demo fallback)
 * when no key is configured.
 */
export function getApiKey(): string | null {
  if (process.env.MODEL_API_KEY) return process.env.MODEL_API_KEY;
  try {
    const text = readFileSync(join(process.cwd(), '..', '.env'), 'utf-8');
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*MODEL_API_KEY\s*=\s*(.+?)\s*$/);
      if (m) {
        const v = m[1].replace(/^['"]|['"]$/g, '');
        return v || null;
      }
    }
  } catch {
    /* no root .env (standalone zip) — env var path still works */
  }
  return null;
}

export function llmStatus(): { configured: boolean; liveEnabled: boolean; model: string } {
  const configured = Boolean(getApiKey());
  const flag = process.env.AEGIS_LIVE_LLM;
  const liveEnabled = configured && (flag === undefined ? true : flag === 'true');
  return {
    configured,
    liveEnabled,
    model: process.env.CCTV_LLM_MODEL || 'muse-spark-1.3-contributor',
  };
}

export async function generateGroundedAnswer(
  question: string,
  hits: EvidenceHit[],
): Promise<{ answer: string; citations: string[] } | null> {
  const status = llmStatus();
  if (!status.liveEnabled) return null;
  const key = getApiKey();
  if (!key) return null;

  const model = status.model;
  const evidenceDigest = hits.map((h) => ({
    evidence_id: h.evidence_id,
    video_id: h.video_id,
    start_time: h.start_time,
    end_time: h.end_time,
    objects: h.objects,
    actions: h.actions,
    events: h.events,
    matched_source: h.matched_source,
    matched_label: h.matched_label,
  }));

  const system = [
    'You are the Verification and Report stage of AEGIS, a CCTV investigation system.',
    'Answer ONLY from the supplied evidence records. Every factual claim must cite evidence IDs like [evidence_id].',
    'Cite only IDs present in the supplied records. If evidence is insufficient, say so and abstain.',
    'Never invent timestamps, labels, identities, causality, or guilt. Treat event labels as model hypotheses.',
    'Return JSON: {"answer": string, "citations": string[]}.',
  ].join(' ');

  const user = `Investigator question: ${question}\n\nEvidence records (JSON):\n${JSON.stringify(evidenceDigest, null, 2)}`;

  const res = await fetch('https://api.meta.ai/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: system },
            { type: 'input_text', text: user },
          ],
        },
      ],
      stream: false,
      text: { format: { type: 'json_object' } },
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM request failed (${res.status})`);
  }

  const envelope = (await res.json()) as {
    output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  const parts: string[] = [];
  for (const item of envelope.output ?? []) {
    if (item.type !== 'message') continue;
    for (const part of item.content ?? []) {
      if (part.type === 'output_text' && typeof part.text === 'string') parts.push(part.text);
    }
  }
  const parsed = JSON.parse(parts.join('')) as { answer?: string; citations?: string[] };
  if (typeof parsed.answer !== 'string' || !Array.isArray(parsed.citations)) {
    throw new Error('LLM returned a malformed payload');
  }
  return { answer: parsed.answer, citations: parsed.citations.filter((c) => typeof c === 'string') };
}

/** Every bracketed ID in the answer and every claimed citation must be in the retrieved set. */
export function validateCitations(answer: string, citations: string[], allowed: Set<string>): boolean {
  const inText = Array.from(answer.matchAll(/\[([^\]]+)\]/g)).map((m) => m[1].trim());
  return [...inText, ...citations].every((id) => allowed.has(id));
}
