import 'server-only';
import { db } from '@/lib/supabase/admin';
import type { PaymentProvider } from './types';
import { unconfiguredProvider } from './providers/unconfigured';
import { templateProvider } from './providers/template';

/** Yeni provayder əlavə etdikdə bura yaz. */
const REGISTRY: Record<string, PaymentProvider> = {
  template: templateProvider,
};

export function getProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER?.trim();
  if (!name) return unconfiguredProvider;
  return REGISTRY[name] ?? unconfiguredProvider;
}

export async function getPriceAzn(): Promise<number> {
  const { data } = await db().from('settings').select('value').eq('key', 'access_price_azn').maybeSingle();
  const n = Number(data?.value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

type PaymentRow = { id: string; provider: string; provider_ref: string | null; status: string; profile_id: string | null };

/**
 * Qayıdış səhifəsində: gözləyən ödənişi provayderdən birbaşa soruşur (varsa).
 * Status YALNIZ provayderin cavabı ilə dəyişir, URL parametri ilə yox.
 */
export async function syncPendingPayment(p: PaymentRow): Promise<string> {
  if (p.status !== 'pending' || !p.provider_ref) return p.status;
  const provider = getProvider();
  if (provider.name !== p.provider || !provider.isConfigured() || !provider.fetchStatus) return p.status;
  try {
    const st = await provider.fetchStatus(p.provider_ref);
    if (st === 'pending') return 'pending';
    const patch: Record<string, unknown> = { status: st };
    if (st === 'paid') patch.paid_at = new Date().toISOString();
    await db().from('payments').update(patch).eq('id', p.id).eq('status', 'pending');
    return st;
  } catch {
    return p.status;
  }
}
