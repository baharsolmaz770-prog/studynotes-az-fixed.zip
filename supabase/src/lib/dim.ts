export const norm = (s?: string | null) => (s ?? '').replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
const FULL: Record<string, number> = { az: 40, math: 32, en: 37 };
/** nisbi bal = 100 × (2×yazılı + kodlaşdırılan + qapalı) / maksimum; tam modeldə rəsmi düsturla eynidir. */
export function dim(rows: { code: string; name: string; kind: string; fraction: number }[]) {
  return [...new Set(rows.map((r) => r.code))].map((code) => {
    const s = rows.filter((r) => r.code === code);
    const w = (k: string) => (k === 'written' ? 2 : 1);
    const max = s.reduce((a, r) => a + w(r.kind), 0);
    return { name: s[0].name, score: Math.round((10000 * s.reduce((a, r) => a + w(r.kind) * r.fraction, 0)) / max) / 100, approx: max !== FULL[code] };
  });
}
