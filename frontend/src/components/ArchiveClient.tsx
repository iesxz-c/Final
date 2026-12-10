'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Archive, FileUp, Film, Search, UploadCloud, X } from 'lucide-react';
import allVideos from '@/data/videos.json';
import { Badge, EmptyState } from '@/components/ui';
import { fmtInt, fmtSec } from '@/lib/format';

type VideoRow = {
  video_id: string;
  category: string;
  source_type: string;
  duration_seconds: number | null;
  fps: number | null;
  frame_count: number | null;
  width: number | null;
  height: number | null;
  file_size_bytes: number | null;
  format: string | null;
};

type ArchivedUpload = {
  name: string;
  size: number;
  type: string;
  lastModified: number;
  kind: 'video' | 'document';
  archivedAt: string;
};

const PAGE_SIZE = 24;
const STORAGE_KEY = 'aegis-archived-uploads-v1';

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ArchiveClient() {
  const videos = allVideos as unknown as VideoRow[];
  const categories = useMemo(
    () => Array.from(new Set(videos.map((v) => v.category))).sort(),
    [videos],
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [source, setSource] = useState<'all' | 'anomaly' | 'normal'>('all');
  const [page, setPage] = useState(0);
  const [uploads, setUploads] = useState<ArchivedUpload[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setUploads(JSON.parse(raw) as ArchivedUpload[]);
    } catch {
      /* storage unavailable (private mode) — uploads stay session-only */
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      if (source !== 'all' && v.source_type !== source) return false;
      if (!q) return true;
      return (
        v.video_id.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        (v.source_type ?? '').toLowerCase().includes(q)
      );
    });
  }, [videos, query, category, source]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  function persist(next: ArchivedUpload[]) {
    setUploads(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* non-fatal */
    }
  }

  function onFiles(files: FileList | null, kind: 'video' | 'document') {
    if (!files?.length) return;
    const now = new Date().toISOString();
    const added: ArchivedUpload[] = Array.from(files).map((f) => ({
      name: f.name,
      size: f.size,
      type: f.type || 'unknown',
      lastModified: f.lastModified,
      kind,
      archivedAt: now,
    }));
    persist([...added, ...uploads]);
  }

  function removeUpload(name: string) {
    persist(uploads.filter((u) => u.name !== name));
  }

  return (
    <div className="space-y-4">
      <div className="panel p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <label className="flex-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Search archive</span>
            <span className="relative mt-2 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search video ID, category…"
                className="w-full rounded-xl border border-line bg-black/40 py-3 pl-10 pr-3 text-sm text-white placeholder:text-neutral-600 focus:border-ember focus:outline-none"
              />
            </span>
          </label>
          <label className="lg:w-48">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Category</span>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
              className="mt-2 w-full rounded-xl border border-line bg-black/40 px-3 py-3 text-sm text-white focus:border-ember focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2" role="group" aria-label="Source type">
            {(['all', 'anomaly', 'normal'] as const).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSource(s);
                  setPage(0);
                }}
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold capitalize transition ${source === s ? 'border-ember bg-ember text-black' : 'border-line bg-white/5 text-neutral-300 hover:border-ember/50'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <p className="mono-num mt-3 text-xs text-neutral-500">
          {fmtInt(filtered.length)} of {fmtInt(videos.length)} videos shown
        </p>
      </div>

      {pageRows.length === 0 ? (
        <EmptyState
          title="No videos match"
          body="No inventoried video matches the current search and filters. Try clearing the search or choosing another category."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pageRows.map((v, i) => (
            <motion.article
              key={v.video_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              className="panel p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <Film className="h-5 w-5 shrink-0 text-ember" />
                <Badge tone={v.source_type === 'normal' ? 'muted' : 'ember'}>{v.source_type}</Badge>
              </div>
              <p className="mt-3 break-all font-mono text-sm font-semibold leading-6 text-white">{v.video_id}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-neutral-400">
                <div><dt className="text-neutral-600">Category</dt><dd className="mt-0.5 text-neutral-200">{v.category}</dd></div>
                <div><dt className="text-neutral-600">Duration</dt><dd className="mt-0.5 text-neutral-200">{fmtSec(v.duration_seconds)}</dd></div>
                <div><dt className="text-neutral-600">Resolution</dt><dd className="mt-0.5 text-neutral-200">{v.width && v.height ? `${v.width}×${v.height}` : '—'}</dd></div>
                <div><dt className="text-neutral-600">Frames</dt><dd className="mt-0.5 text-neutral-200">{fmtInt(v.frame_count)}</dd></div>
                <div><dt className="text-neutral-600">FPS</dt><dd className="mt-0.5 text-neutral-200">{v.fps ?? '—'}</dd></div>
                <div><dt className="text-neutral-600">Size</dt><dd className="mt-0.5 text-neutral-200">{v.file_size_bytes ? formatBytes(v.file_size_bytes) : '—'}</dd></div>
              </dl>
            </motion.article>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="mono-num text-xs text-neutral-500">
          Page {safePage + 1} / {pageCount}
        </p>
        <div className="flex gap-2">
          <button
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
            className="rounded-lg border border-line bg-white/5 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
            className="rounded-lg border border-line bg-white/5 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <label className="panel flex cursor-pointer flex-col items-center justify-center px-6 py-10 text-center transition hover:border-ember/60">
          <UploadCloud className="h-8 w-8 text-ember" />
          <span className="mt-3 font-semibold text-white">Archive a video (metadata only)</span>
          <span className="mt-1 max-w-sm text-xs leading-5 text-ash">
            Files stay on this machine. Only name/size/type metadata is listed below — no upload, no inference, no GPU processing.
          </span>
          <input type="file" accept="video/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files, 'video')} />
        </label>
        <label className="panel flex cursor-pointer flex-col items-center justify-center px-6 py-10 text-center transition hover:border-ember/60">
          <FileUp className="h-8 w-8 text-ember" />
          <span className="mt-3 font-semibold text-white">Archive a research document</span>
          <span className="mt-1 max-w-sm text-xs leading-5 text-ash">
            Papers and notes are catalogued by metadata only, kept in this browser’s storage list.
          </span>
          <input type="file" accept=".pdf,.md,.txt,.docx" multiple className="hidden" onChange={(e) => onFiles(e.target.files, 'document')} />
        </label>
      </div>

      <div className="panel p-5">
        <div className="flex items-center gap-2">
          <Archive className="h-5 w-5 text-ember" />
          <h3 className="font-bold text-white">Locally archived uploads</h3>
          <span className="mono-num text-xs text-neutral-500">({uploads.length})</span>
        </div>
        {uploads.length === 0 ? (
          <p className="mt-3 text-sm text-ash">Nothing archived yet in this browser. Use an upload box above to catalogue a file for the demo.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {uploads.map((u) => (
              <li key={`${u.name}-${u.archivedAt}`} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{u.name}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {u.kind} · {formatBytes(u.size)} · {u.type} · archived {new Date(u.archivedAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => removeUpload(u.name)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-neutral-300 hover:border-ember/60 hover:text-white"
                  aria-label={`Remove ${u.name}`}
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
