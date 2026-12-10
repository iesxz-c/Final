import stats from '@/data/stats.json';
import { Badge, SectionTitle } from '@/components/ui';
import { GradeBars, RetrievalBars, SimpleBars } from '@/components/Charts';
import { fmtInt } from '@/lib/format';

type Agg = Record<string, { value: number; n: number }>;

function aggRows(agg: Record<string, Agg>, metrics: string[]) {
  return metrics.map((m) => ({
    metric: m === 'mrr' ? 'MRR' : m.replace('@', '@ '),
    Lexical: agg.lexical?.[m]?.value ?? 0,
    Dense: agg.vector?.[m]?.value ?? 0,
    Hybrid: agg.hybrid?.[m]?.value ?? 0,
  }));
}

export default function ResearchPage() {
  const retrieval = stats.retrieval as { aggregates: Record<string, Agg> };
  const ablation = (stats.human.ablation_summary ?? {}) as Record<
    string,
    { supported?: number; partial?: number; unsupported?: number; supported_pct?: number; delta_vs_full_pp?: number }
  >;
  const gradeRows = [
    {
      name: 'Baseline',
      Supported: stats.human.fact_baseline?.Supported ?? 0,
      Partial: stats.human.fact_baseline?.Partial ?? 0,
      Unsupported: stats.human.fact_baseline?.Unsupported ?? 0,
    },
    {
      name: 'Full',
      Supported: stats.human.fact_full?.Supported ?? 0,
      Partial: stats.human.fact_full?.Partial ?? 0,
      Unsupported: stats.human.fact_full?.Unsupported ?? 0,
    },
    {
      name: 'No Temporal',
      Supported: ablation.no_temporal?.supported ?? 0,
      Partial: ablation.no_temporal?.partial ?? 0,
      Unsupported: ablation.no_temporal?.unsupported ?? 0,
    },
    {
      name: 'No Verification',
      Supported: ablation.no_verification?.supported ?? 0,
      Partial: ablation.no_verification?.partial ?? 0,
      Unsupported: ablation.no_verification?.unsupported ?? 0,
    },
    {
      name: 'No Planning',
      Supported: ablation.no_planning?.supported ?? 0,
      Partial: ablation.no_planning?.partial ?? 0,
      Unsupported: ablation.no_planning?.unsupported ?? 0,
    },
  ];
  const mech = stats.investigation_mechanical as Record<string, {
    completed?: number;
    investigations?: number;
    claims?: { supported?: number; partially_supported?: number; unsupported?: number };
    latency?: Record<string, { mean?: number }>;
    tokens?: { input_total?: number; output_total?: number; status?: string };
  }>;

  return (
    <div className="space-y-4">
      <SectionTitle kicker="Research and Analytics" title="Measured results, kept separate by meaning.">
        Retrieval coverage, citation, mechanical status, and human-verified correctness are different
        quantities. This page never collapses them into a single “accuracy”.
      </SectionTitle>

      <div className="panel p-5">
        <p className="kicker">Retrieval benchmark (n=22 scored)</p>
        <h3 className="mt-1 text-xl font-bold text-white">Lexical · Dense · Hybrid RRF-60</h3>
        <div className="mt-4">
          <RetrievalBars data={aggRows(retrieval.aggregates, ['recall@5', 'recall@10', 'mrr'])} />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-neutral-500">
                <th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Recall@5</th><th className="py-2 pr-4">Recall@10</th><th className="py-2 pr-4">MRR</th><th className="py-2">n</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Lexical (3A substring)', retrieval.aggregates.lexical],
                  ['Dense (MiniLM-L6-v2 + Qdrant)', retrieval.aggregates.vector],
                  ['Hybrid RRF k=60', retrieval.aggregates.hybrid],
                ] as Array<[string, Agg | undefined]>
              ).map(([label, a]) => (
                <tr key={label} className="border-b border-line/60 text-neutral-200">
                  <td className="py-2.5 pr-4 font-semibold text-white">{label}</td>
                  <td className="mono-num py-2.5 pr-4">{a?.['recall@5']?.value?.toFixed(4) ?? '—'}</td>
                  <td className="mono-num py-2.5 pr-4">{a?.['recall@10']?.value?.toFixed(4) ?? '—'}</td>
                  <td className="mono-num py-2.5 pr-4">{a?.mrr?.value?.toFixed(4) ?? '—'}</td>
                  <td className="mono-num py-2.5">{a?.['recall@5']?.n ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-ash">
          30 queries · 293 judgments · 8 intentionally-empty queries excluded from means. Post-hoc cutoffs (R@1/R@20) exist in the audit trail but are not locked benchmark results.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="kicker">Human evaluation (locked)</p>
          <h3 className="mt-1 text-xl font-bold text-white">Expected-fact support (n=46)</h3>
          <div className="mt-4">
            <GradeBars data={gradeRows} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge>Claims: {fmtInt(stats.human.claims?.Supported ?? 0)} supported · {fmtInt(stats.human.claims?.Partial ?? 0)} partial · {fmtInt((stats.human.claims as { Unsupported?: number } | undefined)?.Unsupported ?? 0)} unsupported</Badge>
          </div>
          <p className="mt-3 text-xs leading-5 text-ash">
            Grades judge the original baseline/full answers. They are not transferred to new demo answers.
          </p>
        </div>

        <div className="panel p-5">
          <p className="kicker">Component ablation</p>
          <h3 className="mt-1 text-xl font-bold text-white">What each stage contributes</h3>
          <div className="mt-4 space-y-3 text-sm">
            {[
              ['Full system', ablation.full?.supported_pct],
              ['No temporal correlation', ablation.no_temporal?.supported_pct],
              ['No verification', ablation.no_verification?.supported_pct],
              ['No planning (fixed plan)', ablation.no_planning?.supported_pct],
            ].map(([label, pct]) => (
              <div key={label as string}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-neutral-200">{label}</span>
                  <span className="mono-num text-ember">{pct ?? '—'}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-ember" style={{ width: `${pct ?? 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-ash">
            Single-component removals under identical corpus, prompts, model, and validators.
            Baseline-vs-full is a two-arm system comparison, not a single ablation.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="kicker">End-to-end (locked investigation)</p>
          <h3 className="mt-1 text-xl font-bold text-white">Mechanical outcomes</h3>
          <div className="mt-4 space-y-2 text-sm">
            {Object.entries(mech).map(([arm, m]) => (
              <div key={arm} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-black/30 px-4 py-3">
                <span className="font-semibold capitalize text-white">{arm}</span>
                <span className="mono-num text-neutral-300">
                  {m.completed ?? '—'}/{m.investigations ?? '—'} completed · latency mean {m.latency?.total?.mean?.toFixed(1) ?? '—'}s · tokens {m.tokens?.status === 'unavailable' ? 'unavailable' : `${fmtInt(m.tokens?.input_total)}/${fmtInt(m.tokens?.output_total)} in/out`}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-ash">Mechanical statuses are validator outcomes, not human semantic verdicts.</p>
        </div>

        <div className="panel p-5">
          <p className="kicker">Fusion & grounding</p>
          <h3 className="mt-1 text-xl font-bold text-white">Evidence integrity</h3>
          <div className="mt-4">
            <SimpleBars
              data={[
                { name: 'All-3-source', records: Math.round(((stats.quantitative.fusion_statistics as { records_with_all_three_sources?: { rate?: number } })?.records_with_all_three_sources?.rate ?? 0) * 100) },
                { name: '≥2-source', records: Math.round(((stats.quantitative.fusion_statistics as { records_with_two_or_more_sources?: { rate?: number } })?.records_with_two_or_more_sources?.rate ?? 0) * 100) },
              ]}
              dataKey="records"
              name="Percent of records"
              unit="%"
              height={180}
            />
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-neutral-300">
            <li>Evidence-ID existence: <span className="mono-num text-white">{(stats.quantitative.structural_grounding as { evidence_id_existence_rate?: number })?.evidence_id_existence_rate ?? '—'}</span></li>
            <li>Unknown / duplicate / cross-video IDs: <span className="mono-num text-white">0 / 0 / 0</span></li>
            <li>Folder agreement (descriptive, not accuracy): <span className="mono-num text-white">{(stats.quantitative.video_level_hypothesis_agreement as { agreement_rate?: number })?.agreement_rate ?? '—'}</span> on 40 videos</li>
            <li>Temporal span overlap (tIoU pilot mean): <span className="mono-num text-white">{(stats.quantitative.temporal_localization_pilot as { mean_tiou?: number })?.mean_tiou ?? '—'}</span> (n=6 pilot)</li>
          </ul>
        </div>
      </div>

      <div className="panel p-5">
        <p className="kicker">Architecture (frozen)</p>
        <h3 className="mt-1 text-xl font-bold text-white">Four agents, deterministic evidence, fail-closed validation</h3>
        <div className="mt-4 grid gap-3 text-sm leading-6 text-neutral-300 md:grid-cols-4">
          {[
            ['3C · Query Planning', 'Natural-language question → validated structured plan. No evidence seen; nothing invented.'],
            ['3D · Evidence Retrieval', 'Deterministic lexical/hybrid retrieval + incident and temporal context expansion over fused records.'],
            ['3E · Temporal Correlation', 'LLM reasons only over supplied evidence; every observation cites record IDs; Python checks containment.'],
            ['3F · Verification + Report', 'Every claim verified exactly once against evidence; unsupported language rejected, never repaired.'],
          ].map(([title, body]) => (
            <div key={title} className="rounded-xl border border-line bg-black/30 p-4">
              <p className="font-semibold text-white">{title}</p>
              <p className="mt-2 text-ash">{body}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-neutral-500">
          Models in the frozen system: YOLO11n (objects) · VideoMAE/Kinetics (generic actions) ·
          VideoMAE/UCF-Crime (surveillance-event hypotheses) · MiniLM-L6-v2 (dense retrieval) ·
          muse-spark-1.3-contributor (3C/3E/3F reasoning, server-side only).
        </p>
      </div>
    </div>
  );
}
