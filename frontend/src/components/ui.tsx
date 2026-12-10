import type { ReactNode } from 'react';

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="panel p-5">
      <p className="kicker">{label}</p>
      <p className="mono-num mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
      {sub ? <p className="mt-1 text-sm text-ash">{sub}</p> : null}
    </div>
  );
}

export function SectionTitle({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <p className="kicker">{kicker}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
      {children ? <p className="mt-3 max-w-3xl text-[15px] leading-7 text-ash">{children}</p> : null}
    </div>
  );
}

export function Badge({ children, tone = 'ember' }: { children: ReactNode; tone?: 'ember' | 'muted' | 'ok' | 'warn' }) {
  const tones: Record<string, string> = {
    ember: 'border-ember/40 bg-ember/10 text-embersoft',
    muted: 'border-line bg-white/5 text-ash',
    ok: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    warn: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="text-lg font-semibold text-white">{title}</p>
      <p className="mt-2 max-w-md text-sm leading-6 text-ash">{body}</p>
    </div>
  );
}
