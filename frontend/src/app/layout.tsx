import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'AEGIS — Agentic AI Framework for Crime Investigation',
  description:
    'Interactive intelligence platform over precomputed AEGIS CCTV evidence, retrieval, and investigation artifacts.',
};

const NAV = [
  { href: '/', label: 'Command Centre' },
  { href: '/investigation', label: 'Investigation Room' },
  { href: '/orchestration', label: 'Orchestration' },
  { href: '/workspace', label: 'Workspace' },
  { href: '/research', label: 'Research' },
  { href: '/archive', label: 'Archive' },
];

function Brand() {
  return (
    <Link href="/" className="block">
      <span className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center bg-ember text-black">
          <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
        </span>
        <span>
          <span className="block text-base font-bold tracking-[0.18em] text-white">AEGIS</span>
          <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-ash">
            Case dossier · CCTV
          </span>
        </span>
      </span>
    </Link>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-neutral-100 antialiased">
        {/* Dossier rail — desktop */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-line bg-ink px-5 py-6 lg:flex">
          <Brand />
          <nav className="mt-10 flex flex-col" aria-label="Primary">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-baseline gap-3 border-b border-line/70 py-3 last:border-b-0"
              >
                <span className="font-mono text-[11px] font-semibold text-ember">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-300 group-hover:text-white">
                  {item.label}
                </span>
              </Link>
            ))}
          </nav>
          <div className="mt-auto border-t border-line pt-4">
            <p className="font-mono text-[10px] uppercase leading-5 tracking-[0.18em] text-neutral-500">
              Frozen evidence only
              <br />
              Live LLM off unless
              <br />
              configured server-side
            </p>
          </div>
        </aside>

        {/* Mobile bar */}
        <header className="sticky top-0 z-40 border-b border-line bg-ink lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Brand />
            <Link href="/investigation" className="bg-ember px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black">
              Investigate
            </Link>
          </div>
          <nav className="flex gap-4 overflow-x-auto border-t border-line px-4 py-2" aria-label="Mobile">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-baseline gap-1.5 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400 hover:text-ember"
              >
                <span className="text-ember">{String(i + 1).padStart(2, '0')}</span>
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <div className="lg:pl-60">
          <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">{children}</main>
          <footer className="border-t border-line">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs leading-5 text-ash sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <p>AEGIS — academic research prototype. All figures are recomputed from frozen repository artifacts; replayed traces are labelled as such.</p>
              <p className="mono-num">Live LLM off by default · Keys stay server-side</p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
