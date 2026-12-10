export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US').format(n);
}

export function fmtSec(sec: number | null | undefined): string {
  if (sec === null || sec === undefined) return '—';
  return `${sec.toFixed(1)}s`;
}

export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function fmtRange(start: number | null | undefined, end: number | null | undefined): string {
  if (start === null || start === undefined || end === null || end === undefined) return '—';
  return `${start.toFixed(1)}–${end.toFixed(1)}s`;
}

export function shortId(id: string): string {
  const parts = id.split('/');
  return parts.length > 1 ? `${parts[parts.length - 2]}/${parts[parts.length - 1]}` : id;
}
