# AEGIS — Interactive Intelligence Platform (frontend demo)

A standalone Next.js demonstration built **only** from precomputed AEGIS
artifacts. It does not rerun YOLO/VideoMAE inference, does not process the
surveillance dataset, and does not modify the research pipeline.

## Run it (Windows-friendly)

Prerequisite: Node.js 18+ (tested with Node 24 / npm 11).

```bat
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

For a production-style demo:

```bat
npm run build
npm start
```

## Optional live answers (server-side only)

Demo mode works with **no keys at all**: retrieval and deterministic
evidence summaries run locally. To enable live LLM generation on the
demo machine only:

1. Copy `.env.example` to `.env.local`
2. Set `MODEL_API_KEY=...` and `AEGIS_LIVE_LLM=true`
3. Restart the dev server

The key is read only in `src/app/api/investigate/route.ts` (server).
Never rename it with a `NEXT_PUBLIC_` prefix. `/api/health` reports only
whether a key is configured (`llmConfigured: true/false`) — it never
exposes the value and never spends API credits probing validity.

Live answers must cite IDs from the retrieved set; the route rejects any
answer citing evidence outside retrieval (422). Without live mode the
Workspace shows a deterministic summary built strictly from retrieved
records.

## Pages

| Route | What it shows |
|---|---|
| `/` | Command Centre — inventory, corpus, retrieval, human grades, label trends (all from frozen artifacts) |
| `/investigation` | Agentic Investigation Room — animated **replay** of frozen 3C→3D→3E→3F traces (I01, I05, I19, I28, I30), clearly labelled replay |
| `/workspace` | Ask the archive — server-side lexical retrieval over the 7,927-record evidence index with timestamps/citations |
| `/research` | Retrieval benchmark, human evaluation, ablations, end-to-end mechanics, fusion integrity, frozen architecture |
| `/archive` | All 899 inventoried videos with metadata; uploads catalogue metadata in browser storage only (no inference, nothing leaves the machine) |

## Data provenance (`src/data/`, generated once from the repo)

| File | Source artifact | Contents |
|---|---|---|
| `videos.json` | `data/inventory/videos.json` | 899 videos × metadata fields only |
| `evidence_index.json` | `data/data_155n/fused_155/evidence.json` | 7,927 trimmed records (labels/confidences/times/refs) for server-side retrieval |
| `cases.json` | `eval/investigation_benchmark_v1.json` | 30 benchmark questions/scopes/facts |
| `replays.json` | `data/evaluations/paired_30case/full-hybrid/` (I01/I05/I19/I28/I30) | Frozen stage traces (plan, retrieval groups, 3E, 3F, timings, verdicts) |
| `stats.json` | inventory summary, fused manifest, retrieval comparison, locked human grades, ablation summary, quantitative + API metrics | Every chart/table number |

Regenerate by re-running the extraction against those source paths
(the demo never recomputes model outputs at runtime).

## Design

Orange (#ff7a18) on near-black charcoal, flat panels, no gradients/glass.
Motion is limited to the Investigation Room replay and subtle entrances
(Framer Motion). Charts use Recharts.

## Guardrails worth knowing in a demo

- Replay ≠ live execution; the Investigation Room says so on screen.
- Schema-valid ≠ correct (the local-LLM study found 7/10 plans with
  stripped video prefixes) — the replay for I28 demonstrates this honestly.
- Mechanical statuses ≠ human correctness. Retrieval ≠ correctness.
- Uploads in Archive are archival metadata only; nothing is inferred.
