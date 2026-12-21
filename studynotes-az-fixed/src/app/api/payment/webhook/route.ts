import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { getProvider } from '@/lib/payments';

export const dynamic = 'force-dynamic';

/**
 * Provayderin serverdən-servera bildirişi. Ödənişi YALNIZ bu və ya provayderin
 * status sorğusu (fetchStatus) təsdiqləyir. Təkrar çağırışlar təhlükəsizdir (idempotent):
 * yeniləmə yalnız status='pending' olduqda işləyir.
 */
export async function POST(req: Request) {
  const provider = getProvider();
  if (!provider.isConfigured()) return NextResponse.json({ error: 'not configured' }, { status: 503 });

  const raw = await req.text();
  let ev;
  try {
    ev = await provider.parseWebhook(raw, req.headers); // imza burada yoxlanır
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  }

  const sb = db();
  const { data: pay } = await sb
    .from('payments')
    .select('id, amount_azn, currency, status')
    .eq('provider', provider.name)
    .eq('provider_ref', ev.providerRef)
    .maybeSingle();
  if (!pay) return NextResponse.json({ error: 'unknown payment' }, { status: 404 });

  if (ev.status === 'paid') {
    const amountOk = Math.abs(Number(pay.amount_azn) - ev.amountAzn) < 0.005 && pay.currency === ev.currency;
    if (!amountOk) {
      await sb.from('payment_events').insert({
        provider: provider.name, event_id: `${ev.eventId}:amount-mismatch`, payment_id: pay.id, payload: ev.raw as object,
      });
      return NextResponse.json({ error: 'amount mismatch' }, { status: 422 });
    }
    await sb
      .from('payments')
      .update({ status: 'paid', paid_at: new Date().toISOString(), raw: ev.raw as object })
      .eq('id', pay.id)
      .eq('status', 'pending');
  } else {
    await sb.from('payments').update({ status: ev.status, raw: ev.raw as object }).eq('id', pay.id).eq('status', 'pending');
  }

  // Audit jurnalı (təkrar hadisə unique pozuntusu verir — normaldır, nəzərə alma)
  await sb.from('payment_events').insert({
    provider: provider.name, event_id: ev.eventId, payment_id: pay.id, payload: ev.raw as object,
  });

  return NextResponse.json({ ok: true });
}
