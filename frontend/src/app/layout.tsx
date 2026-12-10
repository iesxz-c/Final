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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-neutral-100 antialiased">
        <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ember text-black">
                <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <span>
                <span className="block text-base font-bold tracking-[0.18em] text-white">AEGIS</span>
                <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-ash">
                  CCTV Investigation Intelligence
                </span>
              </span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-300 transition hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              href="/investigation"
              className="rounded-lg bg-ember px-4 py-2 text-sm font-semibold text-black transition hover:bg-embersoft md:hidden"
            >
              Investigate
            </Link>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-line px-4 py-2 md:hidden" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>

        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs leading-5 text-ash sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>AEGIS — academic research prototype. All figures are recomputed from frozen repository artifacts; replayed traces are labelled as such.</p>
            <p className="mono-num">Live LLM off by default · Keys stay server-side</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
