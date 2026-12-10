'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  CircleDashed,
  FileSearch,
  History,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  GitBranch,
} from 'lucide-react';
import replays from '@/data/replays.json';
import AgentConstellation from '@/components/AgentConstellation';
import { Badge } from '@/components/ui';
import { fmtInt, fmtRange, shortId } from '@/lib/format';

type LabelConf = { label?: string; confidence?: number };
type Evidence = {
  evidence_id: string;
  video_id: string;
  start_time: number;
  end_time: number;
  objects?: LabelConf[];
  actions?: LabelConf[];
  events?: LabelConf[];
  matched_hits?: Array<Record<string, unknown>>;
};
type Group = {
  incident_id: string;
  video_id: string;
  incident_start_time: number;
  incident_end_time: number;
  event_hypotheses?: string[];
  matched_evidence: Evidence[];
  contextual_evidence_total: number;
  contextual_evidence_sample: Evidence[];
};
type Replay = {
  query_id: string;
  question: string;
  arm: string;
  retrieval?: Record<string, unknown>;
  plan?: {
    intent?: string;
    queries?: Array<{ query: string; source: string | null }>;
    video_id?: string | null;
    start_time?: number | null;
    end_time?: number | null;
    temporal_context_seconds?: number;
  };
  retrieved_evidence_ids: string[];
  groups: Group[];
  summary_3d?: Record<string, number>;
  result_3e?: {
    timeline?: Array<{ start_time: number; end_time: number; evidence_ids: string[]; observation?: { text: string; evidence_ids: string[] } }>;
    correlations?: Array<{ type: string; evidence_ids: string[]; description: string }>;
    inferences?: Array<{ text: string; evidence_ids: string[] }>;
    limitations?: string[];
  } | null;
  result_3f?: {
    verification?: Array<{ claim_id: string; claim: string; status: string; evidence_ids: string[]; reason: string }>;
    report?: { title?: string; summary?: string; timeline?: Array<{ start_time: number; end_time: number; description: string; evidence_ids: string[] }>; findings?: Array<{ text: string; evidence_ids: string[] }>; limitations?: string[] };
  } | null;
  failure?: { stage?: string; type?: string; error?: string } | null;
  validator_verdicts?: Record<string, string>;
  timings?: Record<string, number>;
  token_usage?: Record<string, { input_tokens?: number; output_tokens?: number; total_tokens?: number } | null>;
};

const STAGES = [
  {
    id: '3c',
    name: 'Query Planning Agent',
    sub: 'Question → structured plan',
    icon: FileSearch,
  },
  {
    id: '3d',
    name: 'Evidence Retrieval Agent',
    sub: 'Plan → matched + contextual evidence',
    icon: GitBranch,
  },
  {
    id: '3e',
    name: 'Temporal Correlation Agent',
    sub: 'Evidence → timeline & inferences',
    icon: History,
  },
  {
    id: '3f',
    name: 'Verification + Report Agent',
    sub: 'Claims → verified report',
    icon: ShieldCheck,
  },
];

function StageIcon({ state }: { state: 'done' | 'running' | 'pending' }) {
  if (state === 'done') return <CheckCircle2 className="h-6 w-6 text-emerald-400" />;
  if (state === 'running') return <Loader2 className="h-6 w-6 animate-spin text-ember" />;
  return <CircleDashed className="h-6 w-6 text-neutral-600" />;
}

function labelList(items: LabelConf[] | undefined, limit = 3): string {
  if (!items?.length) return '—';
  return items
    .slice(0, limit)
    .map((x) => x.label ?? '')
    .filter(Boolean)
    .join(', ') || '—';
}

export default function ReplayRoom() {
  const data = replays as unknown as Replay[];
  const [selectedId, setSelectedId] = useState(data[0]?.query_id ?? '');
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const replay = useMemo(() => data.find((r) => r.query_id === selectedId) ?? data[0], [data, selectedId]);
  const totalCtx = replay?.groups.reduce((s, g) => s + (g.contextual_evidence_total ?? 0), 0) ?? 0;
  const timeline = replay?.result_3e?.timeline ?? [];
  const claims = replay?.result_3f?.verification ?? [];

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setStep((s) => {
        if (s >= 4) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 1600);
    return () => clearInterval(t);
  }, [playing]);

  useEffect(() => {
    setStep(-1);
    setPlaying(false);
  }, [selectedId]);

  if (!replay) {
    return (
      <div className="panel p-8 text-center text-ash">
        No replay traces bundled. Run the data-generation script to build them from paired_30case artifacts.
      </div>
    );
  }

  const stageState = (i: number): 'done' | 'running' | 'pending' => {
    if (step > i) return 'done';
    if (step === i && playing) return 'running';
    if (step === i && step > 0) return 'running';
    return 'pending';
  };

  return (
    <div>
      <div className="panel p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warn">Replayed demonstration — precomputed trace, not live execution</Badge>
          <Badge tone="muted">Arm: {replay.arm}</Badge>
          {replay.failure ? <Badge tone="warn">Failure: {replay.failure.stage}/{replay.failure.type}</Badge> : <Badge tone="ok">No failure recorded</Badge>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {data.map((r) => (
            <button
              key={r.query_id}
              onClick={() => setSelectedId(r.query_id)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${r.query_id === selectedId ? 'border-ember bg-ember text-black' : 'border-line bg-white/5 text-neutral-200 hover:border-ember/60'}`}
            >
              {r.query_id}
            </button>
          ))}
        </div>
        <p className="mt-4 text-lg font-semibold leading-7 text-white">“{replay.question}”</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-ember px-4 py-2.5 text-sm font-semibold text-black hover:bg-embersoft"
          >
            <Play className="h-4 w-4" /> Replay investigation
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setStep(-1);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:border-ember/60"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
          <span className="self-center text-xs text-ash">
            Timings: {Object.entries(replay.timings ?? {}).map(([k, v]) => `${k}=${v}s`).join(' · ') || 'not recorded in trimmed trace'}
          </span>
        </div>
      </div>

      {/* Agent constellation — animated handoffs synced to replay step */}
      <div className="panel mt-4 overflow-hidden">
        <div className="grid lg:grid-cols-[1.65fr_1fr]">
          <AgentConstellation
            activeStep={step <= 0 ? (playing ? 0 : -1) : Math.min(step - 1, 3)}
          />
          <div className="border-t border-line p-4 lg:border-l lg:border-t-0">
            <p className="kicker">Agent dialogue (derived from trace)</p>
            <div className="mt-3 space-y-2.5 font-mono text-[11.5px] leading-5">
              {step < 1 && <p className="text-neutral-600">Press “Replay investigation” — packets light up as each agent hands off.</p>}
              {step >= 1 && (
                <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-ember pl-3 text-neutral-300">
                  <span className="text-embersoft">3C → 3D · PLAN</span>{' '}
                  intent={replay.plan?.intent ?? '—'} · {(replay.plan?.queries ?? []).length} quer{(replay.plan?.queries ?? []).length === 1 ? 'y' : 'ies'} · video={replay.plan?.video_id ?? 'none'}
                </motion.p>
              )}
              {step >= 2 && (
                <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-ember pl-3 text-neutral-300">
                  <span className="text-embersoft">3D → 3E · EVIDENCE</span>{' '}
                  {fmtInt(replay.retrieved_evidence_ids.length)} direct · {fmtInt(totalCtx)} contextual · {fmtInt(replay.groups.length)} incident group(s)
                </motion.p>
              )}
              {step >= 3 && (
                <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-ember pl-3 text-neutral-300">
                  <span className="text-embersoft">3E → 3F · CORRELATION</span>{' '}
                  {timeline.length
                    ? `${timeline.length} timeline · ${(replay.result_3e?.correlations ?? []).length} correlations · ${(replay.result_3e?.inferences ?? []).length} inferences`
                    : 'empty timeline (no evidence reached 3E)'}
                </motion.p>
              )}
              {step >= 4 && (
                <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-ember pl-3 text-neutral-300">
                  {replay.failure ? (
                    <>
                      <span className="text-amber-300">3F ✕ REJECTED</span> {replay.failure.stage}/{replay.failure.type} — {replay.failure.error}
                    </>
                  ) : claims.length ? (
                    <>
                      <span className="text-embersoft">3F → INVESTIGATOR · REPORT</span>{' '}
                      {claims.length} claims ({claims.filter((c) => c.status === 'supported').length} supported)
                    </>
                  ) : (
                    <>
                      <span className="text-embersoft">3F → INVESTIGATOR · ABSTAINED</span> no verifiable claims
                    </>
                  )}
                </motion.p>
              )}
            </div>
            <p className="mt-4 border-t border-line pt-3 text-[11px] leading-5 text-neutral-600">
              Original procedural animation — no film stills. Packets are illustrative; counts and text come from the frozen trace.
            </p>
          </div>
        </div>
      </div>

      {/* Agent pipeline */}
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch">
        {STAGES.map((stage, i) => (
          <div key={stage.id} className="contents">
            <motion.div
              animate={step === i + 1 ? { borderColor: '#ff7a18' } : { borderColor: '#2a2a2a' }}
              className={`panel p-4 ${step > i ? 'ring-1 ring-ember/30' : ''}`}
            >
              <div className="flex items-start justify-between">
                <stage.icon className="h-6 w-6 text-ember" />
                <StageIcon state={stageState(i)} />
              </div>
              <p className="mt-3 text-sm font-bold text-white">{stage.id.toUpperCase()} · {stage.name}</p>
              <p className="mt-1 text-xs leading-5 text-ash">{stage.sub}</p>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                validator: {replay.validator_verdicts?.[stage.id] ?? '—'}
              </p>
            </motion.div>
            {i < STAGES.length - 1 ? (
              <div className="hidden items-center justify-center lg:flex" aria-hidden>
                <motion.div
                  animate={{ opacity: step > i + 1 ? 1 : 0.35, scaleX: step > i + 1 ? 1 : 0.7 }}
                  className="h-0.5 w-8 bg-ember"
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step >= 1 && (
          <motion.section key={`s1-${replay.query_id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel mt-4 p-5">
            <p className="kicker">3C · Query Planning</p>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="text-ash">Intent</p><p className="mt-1 font-semibold text-white">{replay.plan?.intent ?? '—'}</p></div>
              <div><p className="text-ash">Video filter</p><p className="mt-1 break-all font-mono text-xs text-neutral-200">{replay.plan?.video_id ?? 'none'}</p></div>
              <div><p className="text-ash">Time window</p><p className="mt-1 text-white">{fmtRange(replay.plan?.start_time ?? null, replay.plan?.end_time ?? null)}</p></div>
              <div><p className="text-ash">Temporal context</p><p className="mt-1 text-white">{replay.plan?.temporal_context_seconds ?? 0}s</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(replay.plan?.queries ?? []).map((q, i) => (
                <span key={i} className="rounded-full border border-line bg-white/5 px-3 py-1.5 text-xs text-neutral-200">
                  “{q.query}” <span className="text-ember">{q.source ?? 'any source'}</span>
                </span>
              ))}
            </div>
          </motion.section>
        )}

        {step >= 2 && (
          <motion.section key={`s2-${replay.query_id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel mt-4 p-5">
            <p className="kicker">3D · Evidence Retrieval</p>
            <p className="mt-2 text-sm text-ash">
              {fmtInt(replay.retrieved_evidence_ids.length)} direct IDs · {fmtInt(totalCtx)} contextual records (corpus-wide incident + temporal expansion, identical for both arms) ·
              {' '}{fmtInt(replay.groups.length)} incident group(s)
            </p>
            <div className="mt-4 space-y-4">
              {replay.groups.map((g) => (
                <div key={g.incident_id} className="rounded-xl border border-line bg-black/30 p-4">
                  <p className="break-all font-mono text-xs text-embersoft">{g.incident_id}</p>
                  <p className="mt-1 text-xs text-ash">{fmtRange(g.incident_start_time, g.incident_end_time)} · hypotheses: {(g.event_hypotheses ?? []).join(', ') || '—'}</p>
                  <div className="mt-3 grid gap-2 md:grid-cols-2">
                    {g.matched_evidence.slice(0, 4).map((r) => (
                      <div key={r.evidence_id} className="rounded-lg border border-ember/25 bg-ember/5 p-3 text-xs">
                        <p className="break-all font-mono text-neutral-100">{shortId(r.evidence_id)}</p>
                        <p className="mt-1 text-ash">{fmtRange(r.start_time, r.end_time)} · objects: {labelList(r.objects)} · events: {labelList(r.events)}</p>
                      </div>
                    ))}
                  </div>
                  {g.contextual_evidence_total > 0 && (
                    <p className="mt-2 text-xs text-neutral-500">
                      + {fmtInt(g.contextual_evidence_total)} contextual records (sample: {g.contextual_evidence_sample.map((r) => shortId(r.evidence_id)).join(', ')})
                    </p>
                  )}
                </div>
              ))}
              {replay.groups.length === 0 && <p className="text-sm text-ash">No incident groups — this replay abstained/returned empty evidence.</p>}
            </div>
          </motion.section>
        )}

        {step >= 3 && (
          <motion.section key={`s3-${replay.query_id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel mt-4 p-5">
            <p className="kicker">3E · Temporal Correlation</p>
            {timeline.length === 0 ? (
              <p className="mt-3 text-sm leading-6 text-ash">Empty timeline — no evidence-backed reasoning was possible in this trace (deterministic empty path).</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {timeline.map((t, i) => (
                  <li key={i} className="rounded-xl border border-line bg-black/30 p-4">
                    <p className="mono-num text-xs font-semibold text-ember">{fmtRange(t.start_time, t.end_time)}</p>
                    <p className="mt-2 text-sm leading-6 text-neutral-200">{t.observation?.text}</p>
                    <p className="mt-2 break-all font-mono text-[11px] text-neutral-500">{(t.evidence_ids ?? []).map(shortId).join(' · ')}</p>
                  </li>
                ))}
              </ol>
            )}
            {(replay.result_3e?.limitations ?? []).length > 0 && (
              <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-ash">
                Limitations recorded: {(replay.result_3e?.limitations ?? []).join(' ')}
              </p>
            )}
          </motion.section>
        )}

        {step >= 4 && (
          <motion.section key={`s4-${replay.query_id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel mt-4 p-5">
            <p className="kicker">3F · Verification + Report</p>
            {replay.failure ? (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                Recorded failure — {replay.failure.stage}/{replay.failure.type}: {replay.failure.error}
              </div>
            ) : claims.length === 0 ? (
              <p className="mt-3 text-sm text-ash">No verifiable claims in this trace (abstention / empty-evidence path).</p>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="ok">supported: {claims.filter((c) => c.status === 'supported').length}</Badge>
                  <Badge>partial: {claims.filter((c) => c.status === 'partially_supported').length}</Badge>
                  <Badge tone="warn">unsupported: {claims.filter((c) => c.status === 'unsupported').length}</Badge>
                  <span className="self-center text-xs text-neutral-500">Mechanical statuses — not human grades.</span>
                </div>
                <ol className="mt-4 space-y-3">
                  {claims.map((c) => (
                    <li key={c.claim_id} className="rounded-xl border border-line bg-black/30 p-4">
                      <p className="text-sm leading-6 text-neutral-100">{c.claim}</p>
                      <p className="mt-2 text-xs text-ash">
                        <span className="font-semibold text-ember">{c.claim_id}</span> · {c.status} · cites: {(c.evidence_ids ?? []).map(shortId).join(', ')}
                      </p>
                      <p className="mt-1 text-xs italic leading-5 text-neutral-500">{c.reason}</p>
                    </li>
                  ))}
                </ol>
                {replay.result_3f?.report?.summary && (
                  <p className="mt-4 border-t border-line pt-3 text-sm leading-6 text-ash">{replay.result_3f.report.summary}</p>
                )}
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
