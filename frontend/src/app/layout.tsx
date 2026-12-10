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
 <header className="sticky top-0 z-40 border-b border-line bg-ink">
 <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
 <Link href="/" className="flex items-center gap-3">
 <span className="flex h-9 w-9 items-center justify-center bg-ember text-black">
 <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
 </span>
 <span>
 <span className="block text-base font-bold tracking-[0.18em] text-white">AEGIS</span>
 <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-ash">
 CCTV Investigation Intelligence
 </span>
 </span>
 </Link>
 <nav className="hidden items-center gap-5 md:flex" aria-label="Primary">
 {NAV.map((item) => (
 <Link
 key={item.href}
 href={item.href}
 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400 transition hover:text-ember"
 >
 {item.label}
 </Link>
 ))}
 </nav>
 <Link
 href="/investigation"
 className="bg-ember px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black md:hidden"
 >
 Investigate
 </Link>
 </div>
 <nav className="flex gap-4 overflow-x-auto border-t border-line px-4 py-2 md:hidden" aria-label="Mobile">
 {NAV.map((item) => (
 <Link
 key={item.href}
 href={item.href}
 className="whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400 hover:text-ember"
 >
 {item.label}
 </Link>
 ))}
 </nav>
 </header>

 <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">{children}</main>

 <footer className="border-t border-line">
 <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs leading-5 text-ash sm:flex-row sm:items-center sm:justify-between sm:px-6">
 <p>AEGIS — academic research prototype. All figures are recomputed from frozen repository artifacts; replayed traces are labelled as such.</p>
 <p className="mono-num">Live LLM off by default · Keys stay server-side</p>
 </div>
 </footer>
 </body>
 </html>
 );
}
