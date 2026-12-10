'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CircleDashed,
  FileSearch,
  GitBranch,
  History,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import replays from '@/data/replays.json';
import { Badge } from '@/components/ui';
import { fmtInt, fmtRange, shortId } from '@/lib/format';

type Replay = (typeof replays)[number];

function mulberry32(seed: number) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Neuron = { x: number; y: number; r: number };
type Link = { a: Neuron; b: Neuron; key: string };

function buildBrain(): { neurons: Neuron[]; links: Link[] } {
  const rand = mulberry32(42);
  const neurons: Neuron[] = [];
  for (let i = 0; i < 110; i++) {
    const left = i % 2 === 0;
    const cx = left ? 330 : 470;
    const cy = 205;
    const angle = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand());
    neurons.push({
      x: cx + Math.cos(angle) * rad * 150,
      y: cy + Math.sin(angle) * rad * 118,
      r: 1.6 + rand() * 2.4,
    });
  }
  const links: Link[] = [];
  const seen = new Set<string>();
  neurons.forEach((n, i) => {
    const near = neurons
      .map((m, j) => ({ j, d: Math.hypot(m.x - n.x, m.y - n.y) }))
      .filter((x) => x.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        links.push({ a: n, b: neurons[j], key });
      }
    }
  });
  return { neurons, links };
}

const AGENT_NODES = [
  { id: '3C', x: 82, y: 92 },
  { id: '3D', x: 82, y: 318 },
  { id: '3E', x: 718, y: 92 },
  { id: '3F', x: 718, y: 318 },
];

const AGENTS = [
  { stage: '3C', name: 'Query Planning Agent', icon: FileSearch, task: 'Translating the question into a validated retrieval plan.' },
  { stage: '3D', name: 'Evidence Retrieval Agent', icon: GitBranch, task: 'Deterministic retrieval + incident/temporal expansion.' },
  { stage: '3E', name: 'Temporal Correlation Agent', icon: History, task: 'Timeline, correlations and inferences over supplied evidence only.' },
  { stage: '3F', name: 'Verification + Report Agent', icon: ShieldCheck, task: 'Every claim verified against evidence; unsupported language rejected.' },
];

export default function OrchestrationBrain() {
  const data = replays as unknown as Replay[];
  const [selectedId, setSelectedId] = useState(data[0]?.query_id ?? '');
  const [phase, setPhase] = useState(0); // completed stages 0..4
  const [playing, setPlaying] = useState(false);
  const replay = useMemo(
    () => data.find((r) => r.query_id === selectedId) ?? data[0],
    [data, selectedId],
  );
  const brain = useMemo(buildBrain, []);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setPhase((p) => {
        if (p >= 4) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, 1800);
    return () => clearInterval(t);
  }, [playing]);

  useEffect(() => {
    setPhase(0);
    setPlaying(false);
  }, [selectedId]);

  if (!replay) {
    return <div className="panel p-8 text-center text-ash">No replay traces bundled.</div>;
  }

  const claims = replay.result_3f?.verification ?? [];
  const timeline = replay.result_3e?.timeline ?? [];
  const totalCtx = replay.groups.reduce((s, g) => s + (g.contextual_evidence_total ?? 0), 0);
  const failureObj = (replay as unknown as {
    failure?: { stage?: string; type?: string; error?: string } | null;
  }).failure ?? null;
  const failedStage = failureObj?.stage?.toLowerCase() ?? null;

  const statusFor = (i: number, stageId: string) => {
    if (failedStage === stageId && phase > i) return 'failed' as const;
    if (phase > i) return 'done' as const;
    if (phase === i && playing) return 'running' as const;
    return 'pending' as const;
  };

  const pulses = brain.links.filter((_, i) => i % 14 === 0).slice(0, 8);

  return (
    <div>
      {/* Controls */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warn">Replayed trace — orchestration visualisation</Badge>
          <Badge tone="muted">{replay.query_id} · {replay.arm}</Badge>
          {failureObj && <Badge tone="warn">Recorded failure at {failureObj.stage}</Badge>}
        </div>
        <p className="mt-3 text-lg font-semibold leading-7 text-white">“{(replay as { question: string }).question}”</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {data.map((r) => (
            <button
              key={r.query_id}
              onClick={() => setSelectedId(r.query_id)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${r.query_id === selectedId ? 'border-ember bg-ember text-black' : 'border-line bg-white/5 text-neutral-200 hover:border-ember/60'}`}
            >
              {r.query_id}
            </button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
          <button
            onClick={() => {
              setPhase(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-ember px-4 py-2.5 text-sm font-semibold text-black hover:bg-embersoft"
          >
            <Play className="h-4 w-4" /> Fire the synapses
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setPhase(0);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:border-ember/60"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </div>
      </div>

      {/* Neural brain */}
      <div className="panel relative mt-4 overflow-hidden">
        <svg viewBox="0 0 800 410" className="block h-[320px] w-full sm:h-[400px]" role="img" aria-label="Neural evidence core connected to four AEGIS agents">
          <defs>
            <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M36 0H0V36" fill="none" stroke="#ffffff" strokeOpacity="0.04" />
            </pattern>
          </defs>
          <rect width="800" height="410" fill="url(#grid)" />

          {/* synapses */}
          {brain.links.map((l) => (
            <line
              key={l.key}
              x1={l.a.x}
              y1={l.a.y}
              x2={l.b.x}
              y2={l.b.y}
              stroke={phase > 0 ? '#ff7a18' : '#ffffff'}
              strokeOpacity={phase > 0 ? 0.28 : 0.12}
              strokeWidth="1"
            />
          ))}
          {/* neurons */}
          {brain.neurons.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r={n.r} fill={i % 9 === 0 ? '#ffb37a' : '#8a8a8a'} fillOpacity={phase > 0 ? 0.9 : 0.55} />
          ))}
          {/* travelling pulses — always flowing (dim at idle, bright when firing) */}
          {pulses.map((l, i) => (
            <g key={i}>
              <circle r="3" fill="#ffc38a" opacity={phase > 0 ? 0.95 : 0.45}>
                <animateMotion
                  dur={`${2.2 + (i % 4) * 0.7}s`}
                  repeatCount="indefinite"
                  path={`M ${l.a.x} ${l.a.y} L ${l.b.x} ${l.b.y}`}
                />
              </circle>
              <circle r="2.2" fill="#ff7a18" opacity={phase > 0 ? 0.8 : 0.35}>
                <animateMotion
                  dur={`${2.2 + (i % 4) * 0.7}s`}
                  begin={`${-(1.1 + (i % 3) * 0.5)}s`}
                  repeatCount="indefinite"
                  path={`M ${l.b.x} ${l.b.y} L ${l.a.x} ${l.a.y}`}
                />
              </circle>
            </g>
          ))}

          {/* case-memory core */}
          <circle cx="400" cy="205" r="30" fill="#ff7a18" fillOpacity="0.14" stroke="#ff7a18" strokeWidth="1.6" />
          <circle cx="400" cy="205" r="7" fill="#ffb37a">
            <animate attributeName="r" values="6;8;6" dur="1.6s" repeatCount="indefinite" />
          </circle>
          <text x="400" y="252" textAnchor="middle" fill="#ffb37a" fontSize="11" fontWeight="700" letterSpacing="2">
            CASE MEMORY
          </text>
          <text x="400" y="266" textAnchor="middle" fill="#737373" fontSize="9" letterSpacing="1">
            155-VIDEO FROZEN EVIDENCE
          </text>

          {/* agent links */}
          {AGENT_NODES.map((node, i) => {
            const active = phase === i && playing;
            const done = phase > i;
            return (
              <g key={node.id}>
                <line
                  x1={node.x}
                  y1={node.y}
                  x2="400"
                  y2="205"
                  stroke={active || done ? '#ff7a18' : '#ffffff'}
                  strokeOpacity={active || done ? 0.8 : 0.16}
                  strokeWidth={active ? 2 : 1.2}
                  strokeDasharray={done && !active ? '5 4' : undefined}
                />
                {/* bidirectional packet streams — always on, brighter when live */}
                <circle r={active || done ? 3.4 : 2.4} fill="#ffc38a" opacity={active || done ? 1 : 0.45}>
                  <animateMotion
                    dur={`${1.8 + i * 0.4}s`}
                    repeatCount="indefinite"
                    path={`M ${node.x} ${node.y} L 400 205`}
                  />
                </circle>
                <circle r={active || done ? 2.6 : 2} fill="#ff7a18" opacity={active || done ? 0.9 : 0.4}>
                  <animateMotion
                    dur={`${2.3 + i * 0.35}s`}
                    begin={`${-(0.9 + i * 0.45)}s`}
                    repeatCount="indefinite"
                    path={`M 400 205 L ${node.x} ${node.y}`}
                  />
                </circle>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="25"
                  fill="#141414"
                  stroke={active || done ? '#ff7a18' : '#3a3a3a'}
                  strokeWidth={active ? 2.2 : 1.4}
                />
                <text x={node.x} y={node.y + 5} textAnchor="middle" fill={active || done ? '#ffb37a' : '#a3a3a3'} fontSize="14" fontWeight="800">
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="absolute bottom-3 left-4 text-[10px] uppercase tracking-[0.2em] text-neutral-600">
          Packets always flow between agents and case memory — brighter when a stage fires · packets illustrative, counts from the trace
        </p>
      </div>

      {/* Agent cards with traces */}
      <div className="mt-4 grid items-stretch gap-3 xl:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
        {AGENTS.map((agent, i) => {
          const status = statusFor(i, agent.stage);
          const Icon = agent.icon;
          return (
            <div key={agent.stage} className="contents">
              <motion.article
                animate={{ borderColor: status === 'running' ? '#ff7a18' : status === 'failed' ? '#f59e0b' : '#2a2a2a' }}
                className="panel flex flex-col p-4"
              >
                <header className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember/15 text-ember">
                    <Icon className="h-5 w-5" />
                  </span>
                  {status === 'done' && <Badge tone="ok">Done</Badge>}
                  {status === 'running' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-ember/40 bg-ember/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-embersoft">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running
                    </span>
                  )}
                  {status === 'pending' && <Badge tone="muted">Pending</Badge>}
                  {status === 'failed' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      <TriangleAlert className="h-3.5 w-3.5" /> Failed
                    </span>
                  )}
                </header>
                <h3 className="mt-3 text-[15px] font-bold uppercase tracking-wide text-white">
                  <span className="text-ember">{agent.stage}</span> · {agent.name}
                </h3>
                <p className="mt-1 text-xs leading-5 text-ash">{agent.task}</p>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    animate={{ width: status === 'done' || status === 'failed' ? '100%' : status === 'running' ? '65%' : '0%' }}
                    transition={{ duration: 0.6 }}
                    className={`h-full rounded-full ${status === 'failed' ? 'bg-amber-400' : 'bg-ember'}`}
                  />
                </div>

                <div className="mt-4 flex-1 text-sm">
                  <AnimatePresence mode="wait">
                    {status === 'pending' && (
                      <motion.p key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-neutral-600">
                        <CircleDashed className="h-4 w-4" /> Awaiting handoff from {i === 0 ? 'the investigator' : AGENTS[i - 1].stage}…
                      </motion.p>
                    )}
                    {status === 'running' && (
                      <motion.div key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2" aria-label="running">
                        <div className="h-2.5 animate-pulse rounded bg-white/10" />
                        <div className="h-2.5 w-4/5 animate-pulse rounded bg-white/10" />
                        <div className="h-2.5 w-3/5 animate-pulse rounded bg-white/10" />
                      </motion.div>
                    )}
                    {(status === 'done' || status === 'failed') && (
                      <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-2.5">
                        {agent.stage === '3c' && (
                          <>
                            <p className="text-neutral-200">intent=<span className="text-embersoft">{replay.plan?.intent ?? '—'}</span></p>
                            <p className="break-all font-mono text-[11px] leading-5 text-neutral-400">video={replay.plan?.video_id ?? 'none'}</p>
                            <p className="font-mono text-[11px] text-neutral-400">{fmtRange(replay.plan?.start_time ?? null, replay.plan?.end_time ?? null)} · ctx {(replay.plan?.temporal_context_seconds ?? 0)}s</p>
                            {(replay.plan?.queries ?? []).map((q, qi) => (
                              <p key={qi} className="rounded-lg bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-neutral-300">
                                “{q.query}” <span className="text-ember">{q.source ?? 'any'}</span>
                              </p>
                            ))}
                          </>
                        )}
                        {agent.stage === '3d' && (
                          <>
                            <p className="text-neutral-200">{fmtInt(replay.retrieved_evidence_ids.length)} direct records</p>
                            <p className="text-neutral-400">{fmtInt(totalCtx)} contextual · {fmtInt(replay.groups.length)} incident group(s)</p>
                            {replay.groups[0] && (
                              <p className="break-all font-mono text-[11px] text-neutral-500">{replay.groups[0].incident_id}</p>
                            )}
                          </>
                        )}
                        {agent.stage === '3e' && (
                          <>
                            <p className="text-neutral-200">{timeline.length} timeline item(s)</p>
                            <p className="text-neutral-400">{(replay.result_3e?.correlations ?? []).length} correlations · {(replay.result_3e?.inferences ?? []).length} inferences</p>
                            {timeline[0]?.observation?.text && <p className="line-clamp-3 text-xs leading-5 text-neutral-400">{timeline[0].observation.text}</p>}
                          </>
                        )}
                        {agent.stage === '3f' && (
                          <>
                            {status === 'failed' ? (
                              <p className="text-amber-200">{failureObj?.error}</p>
                            ) : (
                              <p className="text-neutral-200">{claims.length} claims verified</p>
                            )}
                            <ul className="space-y-1.5 pt-1">
                              {Object.entries(replay.validator_verdicts ?? {}).map(([stage, verdict]) => (
                                <li key={stage} className="flex items-center gap-2 text-xs text-neutral-400">
                                  {verdict === 'pass' ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  ) : (
                                    <X className="h-3.5 w-3.5 text-amber-400" />
                                  )}
                                  <span className="uppercase">{stage} validator</span>
                                  <span className="ml-auto font-semibold text-neutral-300">{verdict}</span>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.article>

              {i < AGENTS.length - 1 && (
                <div className="hidden items-center px-1 xl:flex" aria-hidden>
                  <div className="relative h-0.5 w-10 overflow-visible rounded bg-white/10">
                    <motion.span
                      animate={phase > i ? { opacity: 1, x: [0, 34] } : { opacity: 0.25, x: 0 }}
                      transition={phase > i ? { duration: 1.1, repeat: Infinity, ease: 'linear' } : {}}
                      className="absolute -top-[3px] left-0 h-2 w-2 rounded-full bg-ember"
                    />
                    <span className={`absolute inset-y-0 left-0 ${phase > i ? 'w-full bg-ember/70' : 'w-0'} rounded`} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-center text-xs leading-5 text-neutral-600">
        Linear fail-closed pipeline — a rejected stage stops the run (no loops, no silent retries), exactly as in production.
      </p>
    </div>
  );
}
