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
    <div className="border-t border-line pt-4">
      <p className="kicker">{label}</p>
      <p className="font-display mt-2 text-[34px] leading-none text-white">{value}</p>
      {sub ? <p className="mt-2 text-[13px] leading-5 text-ash">{sub}</p> : null}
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
    <div className="mb-10 border-t-4 border-double border-ember/70 pt-6">
      <p className="kicker">{kicker}</p>
      <h2 className="font-display mt-3 text-[38px] leading-[1.1] text-white">{title}</h2>
      {children ? (
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ash">{children}</p>
      ) : null}
    </div>
  );
}

export function Badge({
  children,
  tone = 'ember',
}: {
  children: ReactNode;
  tone?: 'ember' | 'muted' | 'ok' | 'warn';
}) {
  const tones: Record<string, string> = {
    ember: 'border-ember/50 text-embersoft',
    muted: 'border-line text-ash',
    ok: 'border-emerald-600/60 text-emerald-300',
    warn: 'border-amber-600/60 text-amber-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="border border-dashed border-line px-6 py-14 text-center">
      <p className="font-display text-xl text-white">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ash">{body}</p>
    </div>
  );
}
