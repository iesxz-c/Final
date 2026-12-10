import evidenceIndex from '@/data/evidence_index.json';

export type IndexedEvidence = {
  evidence_id: string;
  video_id: string;
  start_time: number;
  end_time: number;
  objects: Array<{ label?: string; confidence?: number }>;
  actions: Array<{ label?: string; confidence?: number }>;
  events: Array<{ label?: string; confidence?: number }>;
  source_references: string[];
  anomaly_score?: number;
};

export type EvidenceHit = IndexedEvidence & {
  matched_source: 'object' | 'generic_action' | 'surveillance_event' | 'record';
  matched_label: string;
  confidence: number;
};

const RECORDS = evidenceIndex as IndexedEvidence[];

function norm(s: string): string {
  return s.toLowerCase().trim();
}

/**
 * Mirrors the frozen Phase-3A spirit: case-insensitive substring matching
 * over object class names, action/event labels, IDs, and references.
 * Exact-label hits rank first, then higher confidence, then video/time.
 */
export function retrieveLexical(question: string, limit = 12): EvidenceHit[] {
  const q = norm(question);
  if (!q) return [];
  // Honour an explicit "between X and Y seconds" window (overlap), mirroring
  // production's plan/scope time filtering. No window mentioned -> no filter.
  const range = q.match(/between\s+(\d+(?:\.\d+)?)\s+and\s+(\d+(?:\.\d+)?)\s+seconds/);
  const pool = range
    ? RECORDS.filter((r) => r.end_time >= Number(range[1]) && r.start_time <= Number(range[2]))
    : RECORDS;
  const hits: EvidenceHit[] = [];

  for (const r of pool) {
    const streams: Array<[EvidenceHit['matched_source'], Array<{ label?: string; confidence?: number }>]> = [
      ['object', r.objects],
      ['generic_action', r.actions],
      ['surveillance_event', r.events],
    ];
    for (const [source, entries] of streams) {
      for (const e of entries ?? []) {
        const label = e.label ?? '';
        if (label && norm(label).includes(q)) {
          hits.push({ ...r, matched_source: source, matched_label: label, confidence: e.confidence ?? 0 });
        }
      }
    }
    const idFields: Array<[string, string]> = [
      [r.video_id ?? '', r.video_id ?? ''],
      [r.evidence_id ?? '', r.evidence_id ?? ''],
    ];
    for (const ref of r.source_references ?? []) idFields.push([ref, ref]);
    for (const [value] of idFields) {
      if (value && norm(value).includes(q)) {
        hits.push({ ...r, matched_source: 'record', matched_label: value, confidence: r.anomaly_score ?? 0 });
      }
    }
  }

  // Phrase queries ("person detections in …") rarely substring-match a single
  // label; fall back to token-overlap scoring so natural questions still work.
  // Video-ID tokens dominate (a named file should filter hard), then exact
  // label tokens, then partial label matches.
  if (hits.length === 0) {
    const stopwords = new Set(['show', 'find', 'the', 'and', 'with', 'what', 'when', 'where', 'were', 'was', 'are', 'did', 'does', 'during', 'between', 'seconds', 'second', 'evidence', 'detections', 'detection', 'activity', 'activities']);
    const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !stopwords.has(t));
    const scored: Array<EvidenceHit & { _score: number }> = [];
    for (const r of pool) {
      const videoHay = norm(r.video_id ?? '');
      let videoScore = 0;
      for (const t of tokens) {
        if (videoHay.includes(t)) videoScore += 100;
        if (norm(r.evidence_id ?? '').includes(t)) videoScore += 40;
      }
      let best: EvidenceHit | null = null;
      let bestScore = -1;
      const streams: Array<[EvidenceHit['matched_source'], Array<{ label?: string; confidence?: number }>]> = [
        ['object', r.objects],
        ['generic_action', r.actions],
        ['surveillance_event', r.events],
      ];
      for (const [source, entries] of streams) {
        for (const e of entries ?? []) {
          const label = norm(e.label ?? '');
          if (!label) continue;
          let score = videoScore;
          for (const t of tokens) {
            if (label === t) score += 30;
            else if (label.includes(t)) score += 10;
          }
          if (score > bestScore) {
            bestScore = score;
            best = { ...r, matched_source: source, matched_label: e.label ?? '', confidence: e.confidence ?? 0 };
          }
        }
      }
      // Require label support when the video token does not identify the file;
      // video-token-only records still surface with their strongest stream.
      if (best && bestScore > 0) scored.push({ ...best, _score: bestScore });
    }
    scored.sort(
      (a, b) =>
        b._score - a._score ||
        b.confidence - a.confidence ||
        String(a.video_id).localeCompare(String(b.video_id)) ||
        a.start_time - b.start_time,
    );
    return scored.slice(0, limit).map(({ _score, ...rest }) => rest);
  }

  hits.sort((a, b) => {
    const exactA = norm(a.matched_label) === q ? 0 : 1;
    const exactB = norm(b.matched_label) === q ? 0 : 1;
    return (
      exactA - exactB ||
      b.confidence - a.confidence ||
      String(a.video_id).localeCompare(String(b.video_id)) ||
      a.start_time - b.start_time ||
      String(a.evidence_id).localeCompare(String(b.evidence_id))
    );
  });
  // One hit per record for display (best-ranked stream wins).
  const seen = new Set<string>();
  return hits
    .filter((h) => (seen.has(h.evidence_id) ? false : (seen.add(h.evidence_id), true)))
    .slice(0, limit);
}

export function deterministicSummary(hits: EvidenceHit[]): string {
  if (!hits.length) {
    return 'No evidence records matched this question in the frozen 155-video index. With no supporting records, AEGIS abstains rather than inventing an answer.';
  }
  const videos = Array.from(new Set(hits.map((h) => h.video_id)));
  const lines = hits.slice(0, 6).map((h) => {
    const streams = [
      h.objects?.length ? `objects [${h.objects.map((o) => o.label).filter(Boolean).join(', ')}]` : '',
      h.actions?.length ? `actions [${h.actions.map((a) => a.label).filter(Boolean).join(', ')}]` : '',
      h.events?.length ? `events [${h.events.map((e) => e.label).filter(Boolean).join(', ')}]` : '',
    ].filter(Boolean);
    return `- ${h.evidence_id} (${h.start_time?.toFixed?.(1)}s–${h.end_time?.toFixed?.(1)}s) matched via ${h.matched_source} “${h.matched_label}”${streams.length ? `; contains ${streams.join('; ')}` : ''}.`;
  });
  return [
    `Retrieval found ${hits.length} supporting record(s) across ${videos.length} video(s). Key evidence:`,
    ...lines,
    hits.length > 6 ? `…and ${hits.length - 6} more record(s) listed below.` : '',
    'This is a deterministic evidence summary for demo mode (no live LLM configured). Enable server-side live mode to generate a narrative answer over exactly these records — citations will be validated against this set.',
  ]
    .filter(Boolean)
    .join('\n');
}
