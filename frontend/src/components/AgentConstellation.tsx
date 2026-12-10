'use client';

import { useEffect, useRef } from 'react';

type NodeDef = { id: string; label: string; x: number; y: number };

const NODES: NodeDef[] = [
  { id: '3C', label: 'Query Planning', x: 0.13, y: 0.42 },
  { id: '3D', label: 'Evidence Retrieval', x: 0.38, y: 0.62 },
  { id: '3E', label: 'Temporal Correlation', x: 0.63, y: 0.38 },
  { id: '3F', label: 'Verification + Report', x: 0.87, y: 0.58 },
];

type Packet = { edge: number; t: number; speed: number; size: number };
type Mote = { x: number; y: number; vx: number; vy: number; size: number; alpha: number };

function quad(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

/**
 * Canvas constellation: orange evidence packets travel 3C→3D→3E→3F.
 * `activeStep`: -1 idle, 0..3 = currently highlighted agent (0-based),
 * completed edges stay lit. Purely presentational — driven by ReplayRoom's
 * step state, never by live execution.
 */
export default function AgentConstellation({ activeStep }: { activeStep: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef(activeStep);
  stepRef.current = activeStep;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    const packets: Packet[] = [];
    const motes: Mote[] = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: (Math.random() - 0.5) * 0.00035,
      size: Math.random() * 1.6 + 0.4,
      alpha: Math.random() * 0.5 + 0.12,
    }));

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const control = (a: NodeDef, b: NodeDef) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2 - 0.16,
    });

    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const step = stepRef.current;
      ctx.clearRect(0, 0, w, h);

      // ambient motes
      for (const m of motes) {
        m.x += m.vx * dt * 0.06;
        m.y += m.vy * dt * 0.06;
        if (m.x < 0) m.x += 1;
        if (m.x > 1) m.x -= 1;
        if (m.y < 0) m.y += 1;
        if (m.y > 1) m.y -= 1;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 150, 60, ${m.alpha})`;
        ctx.fill();
      }

      // edges
      for (let i = 0; i < NODES.length - 1; i++) {
        const a = NODES[i];
        const b = NODES[i + 1];
        const c = control(a, b);
        const done = step > i;
        ctx.beginPath();
        ctx.moveTo(a.x * w, a.y * h);
        ctx.quadraticCurveTo(c.x * w, c.y * h, b.x * w, b.y * h);
        ctx.strokeStyle = done ? 'rgba(255, 122, 24, 0.85)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = done ? 2 : 1.2;
        ctx.stroke();

        // spawn packets: fast on the active edge, gentle drift on done edges
        const active = step === i + 1;
        if (!reduced && (active || done) && Math.random() < (active ? 0.35 : 0.05)) {
          packets.push({ edge: i, t: 0, speed: (active ? 0.0016 : 0.0006) * dt, size: active ? 3.2 : 2.2 });
        }
      }

      // packets
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += p.speed;
        if (p.t >= 1) {
          packets.splice(i, 1);
          continue;
        }
        const a = NODES[p.edge];
        const b = NODES[p.edge + 1];
        const c = control(a, b);
        const x = quad(a.x * w, c.x * w, b.x * w, p.t);
        const y = quad(a.y * h, c.y * h, b.y * h, p.t);
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 160, 70, 0.95)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, p.size * 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 122, 24, 0.35)';
        ctx.stroke();
      }

      // nodes
      const pulse = 1 + Math.sin(now / 420) * 0.06;
      NODES.forEach((node, i) => {
        const x = node.x * w;
        const y = node.y * h;
        const active = step === i;
        const done = step > i;
        const r = (active ? 26 : 20) * pulse;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
        ctx.strokeStyle = active
          ? 'rgba(255, 122, 24, 0.55)'
          : done
            ? 'rgba(255, 122, 24, 0.25)'
            : 'rgba(255, 255, 255, 0.10)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = active || done ? 'rgba(255, 122, 24, 0.16)' : 'rgba(255, 255, 255, 0.04)';
        ctx.fill();
        ctx.strokeStyle = active || done ? 'rgba(255, 140, 40, 0.95)' : 'rgba(255, 255, 255, 0.28)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = active || done ? '#ffb37a' : 'rgba(255,255,255,0.5)';
        ctx.fill();
      });

      if (!reduced) raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative h-[300px] w-full overflow-hidden bg-black/40 sm:h-[340px]" aria-hidden>
      <canvas ref={canvasRef} className="absolute inset-0" />
      {NODES.map((n, i) => (
        <div
          key={n.id}
          className="pointer-events-none absolute -translate-x-1/2 text-center"
          style={{ left: `${n.x * 100}%`, top: `calc(${n.y * 100}% + 30px)` }}
        >
          <p className={`text-sm font-bold tracking-widest ${activeStep >= i ? 'text-embersoft' : 'text-neutral-400'}`}>
            {n.id}
          </p>
          <p className="mt-0.5 hidden text-[10px] uppercase tracking-wider text-neutral-500 sm:block">{n.label}</p>
        </div>
      ))}
      <p className="pointer-events-none absolute left-3 top-3 text-[10px] uppercase tracking-[0.2em] text-neutral-600">
        Evidence packets · agent handoffs
      </p>
    </div>
  );
}
