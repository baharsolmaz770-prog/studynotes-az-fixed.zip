import { createHash, randomBytes } from 'crypto';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const randomToken = () => randomBytes(32).toString('hex');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateStudentCode(): string {
  const bytes = randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `SN-${s}`;
}

/** +994XXXXXXXXX formasına salır; yararsızdırsa null. */
export function normalizePhone(input: string): string | null {
  const d = input.replace(/\D/g, '');
  let nine: string;
  if (d.startsWith('994') && d.length === 12) nine = d.slice(3);
  else if (d.startsWith('0') && d.length === 10) nine = d.slice(1);
  else if (d.length === 9) nine = d;
  else return null;
  return `+994${nine}`;
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat('az-AZ', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Baku' }).format(new Date(iso))
    : '—';

export const fmtDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} dəq ${s} san` : `${s} san`;
};

export const num = (v: unknown) => Number(v ?? 0);
export const round1 = (n: number) => Math.round(n * 10) / 10;
export const round2 = (n: number) => Math.round(n * 100) / 100;

export const CATEGORY_LABEL: Record<string, string> = {
  buraxilis: 'Buraxılış sınağı',
  ferdi: 'Fərdi fənn sınağı',
};
