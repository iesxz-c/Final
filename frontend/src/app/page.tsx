import Link from 'next/link';
import { ArrowRight, Database, FileSearch, History, Radar, Layers, Video } from 'lucide-react';
import stats from '@/data/stats.json';
import videos from '@/data/videos.json';
import { Badge, SectionTitle, StatCard } from '@/components/ui';
import { GradeBars, RetrievalBars, SimpleBars } from '@/components/Charts';
import { fmtInt } from '@/lib/format';

type Entry = [string, number];

export default function CommandCentrePage() {
  const inv = stats.inventory as unknown as {
    total_videos: number;
    anomaly_videos: number;
    normal_videos: number;
    by_category: Record<string, { count: number; total_duration_seconds: number }>;
  };
  const corpus = stats.corpus as unknown as {
    evidence_records: number;
    incident_regions: number;
    source_presence: Record<string, number>;
    top_object_labels: Entry[];
    top_generic_action_labels: Entry[];
    top_event_labels: Entry[];
  };
  const retrieval = (stats.retrieval.aggregates ?? {}) as unknown as Record<string, Record<string, { value: number }>>;
  const retrievalRows = ['recall@5', 'recall@10', 'mrr'].map((metric) => ({
    metric: metric === 'mrr' ? 'MRR' : metric.replace('@', '@ '),
    Lexical: retrieval.lexical?.[metric]?.value ?? 0,
    Dense: retrieval.vector?.[metric]?.value ?? 0,
    Hybrid: retrieval.hybrid?.[metric]?.value ?? 0,
  }));
  const categoryRows = Object.entries(inv.by_category)
    .map(([name, v]) => ({ name, videos: v.count }))
    .sort((a, b) => b.videos - a.videos);
  const sourceRows = [
    { name: 'Object', records: corpus.source_presence.object ?? 0 },
    { name: 'Generic action', records: corpus.source_presence.generic_action ?? 0 },
    { name: 'Surveillance event', records: corpus.source_presence.surveillance_event ?? 0 },
    { name: 'All three', records: corpus.source_presence.all_three ?? 0 },
  ];
  const gradeRows = [
    {
      name: 'Baseline (human)',
      Supported: stats.human.fact_baseline?.Supported ?? 0,
      Partial: stats.human.fact_baseline?.Partial ?? 0,
      Unsupported: stats.human.fact_baseline?.Unsupported ?? 0,
    },
    {
      name: 'Full (human)',
      Supported: stats.human.fact_full?.Supported ?? 0,
      Partial: stats.human.fact_full?.Partial ?? 0,
      Unsupported: stats.human.fact_full?.Unsupported ?? 0,
    },
  ];

  return (
    <div>
      <SectionTitle kicker="Command Centre" title="CCTV evidence, measured end to end.">
        Every number on this page is recomputed from the frozen repository artifacts — inventory,
        fused evidence, retrieval benchmark, and the locked human grades. Nothing here is re-inferred.
      </SectionTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone="ok">Artifacts: 155-video corpus</Badge>
        <Badge>Investigation benchmark: 30 cases · 46 facts</Badge>
        <Badge tone="muted">No live inference in demo mode</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Inventory videos" value={fmtInt(inv.total_videos)} sub={`${fmtInt(inv.anomaly_videos)} anomaly · ${fmtInt(inv.normal_videos)} normal`} />
        <StatCard label="Fused evidence records" value={fmtInt(corpus.evidence_records)} sub="155-video evaluation corpus" />
        <StatCard label="Incident regions" value={fmtInt(corpus.incident_regions)} sub="Phase-2D grouping, gap ≤ 1.0s seed rule" />
        <StatCard label="Indexed videos (this app)" value={fmtInt(videos.length)} sub="Metadata only — no video processing" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="panel p-5 lg:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="kicker">Retrieval benchmark</p>
              <h3 className="mt-1 text-xl font-bold text-white">Lexical vs dense vs hybrid (RRF-60)</h3>
              <p className="mt-1 text-sm text-ash">n=22 scored queries · 293 judgments · Recall@K = relevant in top-K / all relevant</p>
            </div>
            <Radar className="h-6 w-6 shrink-0 text-ember" />
          </div>
          <RetrievalBars data={retrievalRows} />
          <p className="mt-3 text-xs leading-5 text-ash">
            Hybrid leads on all three metrics; lexical is strongest at exact-label matching (MRR), dense carries temporal wording.
          </p>
        </div>

        <div className="panel p-5">
          <p className="kicker">Human assessment</p>
          <h3 className="mt-1 text-xl font-bold text-white">Expected-fact support (n=46)</h3>
          <div className="mt-4">
            <GradeBars data={gradeRows} />
          </div>
          <p className="mt-3 text-xs leading-5 text-ash">Locked external grades — see Research page. Rates are support, never “accuracy”.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="kicker">Archive composition</p>
          <h3 className="mt-1 text-xl font-bold text-white">Videos by category (inventory)</h3>
          <div className="mt-4">
            <SimpleBars data={categoryRows} dataKey="videos" name="Videos" height={300} />
          </div>
        </div>
        <div className="panel p-5">
          <p className="kicker">Evidence coverage</p>
          <h3 className="mt-1 text-xl font-bold text-white">Records by evidence stream</h3>
          <div className="mt-4">
            <SimpleBars data={sourceRows} dataKey="records" name="Records" height={300} />
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          {
            icon: History,
            title: 'Replay an investigation',
            body: 'Watch a frozen trace move through planning, retrieval, temporal correlation, and verification — labelled replay, never fake-live.',
            href: '/investigation',
            cta: 'Open Investigation Room',
          },
          {
            icon: FileSearch,
            title: 'Ask the archive',
            body: 'Natural-language questions retrieve real evidence records with timestamps and citations. Live LLM is off unless configured server-side.',
            href: '/workspace',
            cta: 'Open Workspace',
          },
          {
            icon: Database,
            title: 'Browse the archive',
            body: 'All 899 inventoried videos with durations and metadata. Uploads are archival only and never trigger inference.',
            href: '/archive',
            cta: 'Browse Archive',
          },
        ].map((card) => (
          <Link key={card.href} href={card.href} className="panel group p-6 transition hover:border-ember/50">
            <card.icon className="h-7 w-7 text-ember" />
            <h3 className="mt-4 text-lg font-bold text-white">{card.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ash">{card.body}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ember group-hover:gap-3">
              {card.cta} <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="panel p-5">
          <p className="kicker">Top object labels</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {corpus.top_object_labels.slice(0, 8).map(([label, count]) => (
              <li key={label} className="flex items-center justify-between border-b border-line/70 pb-1.5 last:border-0">
                <span className="text-neutral-200">{label}</span>
                <span className="mono-num text-ash">{fmtInt(count)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel p-5">
          <p className="kicker">Top generic actions</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {corpus.top_generic_action_labels.slice(0, 8).map(([label, count]) => (
              <li key={label} className="flex items-center justify-between border-b border-line/70 pb-1.5 last:border-0">
                <span className="text-neutral-200">{label}</span>
                <span className="mono-num text-ash">{fmtInt(count)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel p-5">
          <p className="kicker">Top surveillance events</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {corpus.top_event_labels.slice(0, 8).map(([label, count]) => (
              <li key={label} className="flex items-center justify-between border-b border-line/70 pb-1.5 last:border-0">
                <span className="text-neutral-200">{label}</span>
                <span className="mono-num text-ash">{fmtInt(count)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="panel mt-4 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Layers className="mt-0.5 h-6 w-6 shrink-0 text-ember" />
          <div>
            <p className="font-semibold text-white">How to read AEGIS</p>
            <p className="mt-1 text-sm leading-6 text-ash">
              Retrieval surfaces evidence; citations point at records; only human grading establishes semantic correctness.
              Validity, coverage, and correctness are kept separate throughout this platform.
            </p>
          </div>
        </div>
        <Link href="/research" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-ember px-4 py-2.5 text-sm font-semibold text-black hover:bg-embersoft">
          <Video className="h-4 w-4" /> Research & metrics
        </Link>
      </div>
    </div>
  );
}
