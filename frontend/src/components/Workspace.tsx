'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileSearch, Loader2, Send, ShieldCheck, TriangleAlert } from 'lucide-react';
import cases from '@/data/cases.json';
import { Badge } from '@/components/ui';
import { fmtRange, shortId } from '@/lib/format';

type EvidenceHit = {
  evidence_id: string;
  video_id: string;
  start_time: number;
  end_time: number;
  objects: Array<{ label?: string; confidence?: number }>;
  actions: Array<{ label?: string; confidence?: number }>;
  events: Array<{ label?: string; confidence?: number }>;
  matched_source: string;
  matched_label: string;
  confidence: number;
  source_references: string[];
};

type ApiResponse = {
  ok: boolean;
  mode?: string;
  message?: string;
  answer?: string;
  citations?: string[];
  hits?: EvidenceHit[];
  error?: string;
};

const PRESETS = cases.slice(0, 8).map((c) => c.question);

function labels(items: Array<{ label?: string }> | undefined, limit = 4): string {
  if (!items?.length) return '—';
  const out = items.map((x) => x.label ?? '').filter(Boolean).slice(0, limit);
  return out.length ? out.join(', ') : '—';
}

export default function Workspace() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitpreset(q: string) {
    setQuestion(q);
    await run(q);
  }

  async function run(q = question) {
    const trimmed = q.trim();
    if (!trimmed) {
      setError('Enter a question first.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await res.json()) as ApiResponse;
      if (!res.ok) {
        setError(data.error ?? `Request failed (${res.status}).`);
        setResult(data);
      } else {
        setResult(data);
      }
    } catch {
      setError('Could not reach the local API route. Is the dev server running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <div className="panel h-fit p-5">
        <p className="kicker">Investigation Workspace</p>
        <h2 className="mt-2 text-xl font-bold text-white">Ask the evidence archive</h2>
        <p className="mt-2 text-sm leading-6 text-ash">
          Server-side lexical retrieval over the frozen 155-video evidence index. Live LLM generation
          runs only when configured on the server (never in the browser); otherwise you get a
          deterministic, citation-checked evidence summary.
        </p>
        <label htmlFor="q" className="mt-5 block text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Investigator question
        </label>
        <textarea
          id="q"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={4}
          placeholder="e.g. Show person detections in Burglary032 between 27 and 49 seconds"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-black/40 px-3 py-3 text-sm leading-6 text-white placeholder:text-neutral-600 focus:border-ember focus:outline-none"
        />
        <button
          onClick={() => run()}
          disabled={loading}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ember px-4 py-3 text-sm font-semibold text-black transition hover:bg-embersoft disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {loading ? 'Retrieving evidence…' : 'Retrieve & answer'}
        </button>
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Benchmark presets</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {PRESETS.map((q) => (
              <button
                key={q}
                onClick={() => submitpreset(q)}
                className="rounded-lg border border-line bg-white/[0.03] px-3 py-2 text-left text-xs leading-5 text-neutral-300 transition hover:border-ember/50 hover:text-white"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-neutral-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
          Citations are validated server-side against the retrieved ID set; ungrounded citations are rejected, never shown.
        </p>
      </div>

      <div className="space-y-4">
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!result && !error && !loading && (
          <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
            <FileSearch className="h-10 w-10 text-ember" />
            <p className="mt-4 text-lg font-semibold text-white">No investigation yet</p>
            <p className="mt-2 max-w-md text-sm leading-6 text-ash">
              Pick a preset or type a question. Retrieval runs against the frozen evidence index — timestamps and IDs below are real records.
            </p>
          </div>
        )}

        {loading && (
          <div className="panel flex items-center gap-3 p-6 text-sm text-neutral-300">
            <Loader2 className="h-5 w-5 animate-spin text-ember" /> Searching evidence index…
          </div>
        )}

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="panel p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={result.mode === 'live' ? 'ok' : 'muted'}>
                  {result.mode === 'live' ? 'Live LLM (server-side)' : 'Demo mode — no live LLM call'}
                </Badge>
                <Badge>{(result.hits ?? []).length} evidence records</Badge>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-neutral-100">
                {result.answer ?? result.message ?? 'No answer produced.'}
              </p>
              {(result.citations ?? []).length > 0 && (
                <p className="mt-4 break-all border-t border-line pt-3 font-mono text-[11px] leading-5 text-neutral-500">
                  Validated citations: {(result.citations ?? []).map(shortId).join(' · ')}
                </p>
              )}
            </div>

            <div className="panel p-5">
              <p className="kicker">Retrieved evidence</p>
              <div className="mt-4 space-y-3">
                {(result.hits ?? []).length === 0 && <p className="text-sm text-ash">No records matched. Try a label that exists in the corpus (person, fighting, burglary, truck…). Empty results are a finding, not an error.</p>}
                {(result.hits ?? []).map((h) => (
                  <article key={h.evidence_id} className="rounded-xl border border-line bg-black/30 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-ember/15 px-2 py-1 font-semibold text-embersoft">{h.matched_source}</span>
                      <span className="font-semibold text-white">“{h.matched_label}”</span>
                      <span className="mono-num text-neutral-400">{fmtRange(h.start_time, h.end_time)}</span>
                      <span className="mono-num text-neutral-500">conf {h.confidence?.toFixed?.(3) ?? h.confidence}</span>
                    </div>
                    <p className="mt-2 break-all font-mono text-[11px] text-neutral-400">{h.evidence_id}</p>
                    <p className="mt-1 text-xs leading-5 text-neutral-500">
                      objects: {labels(h.objects)} · actions: {labels(h.actions)} · events: {labels(h.events)}
                    </p>
                    {(h.source_references ?? []).length > 0 && (
                      <p className="mt-1 break-all font-mono text-[11px] text-neutral-600">{h.source_references[0]}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
