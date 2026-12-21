import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/supabase/admin';
import { getProvider, getPriceAzn } from '@/lib/payments';
import { PaymentNotConfiguredError } from '@/lib/payments/types';
import { randomToken, sha256 } from '@/lib/utils';
import { getSessionProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const me = await getSessionProfile();
  if (me) return NextResponse.json({ error: 'Siz artıq daxil olmusunuz.' }, { status: 400 });

  const provider = getProvider();
  if (!provider.isConfigured())
    return NextResponse.json(
      { error: 'Ödəniş sistemi hələ qoşulmayıb. Zəhmət olmasa bir az sonra yenidən cəhd edin.' },
      { status: 503 },
    );

  const price = await getPriceAzn();
  if (price <= 0)
    return NextResponse.json({ error: 'Giriş paketinin qiyməti hələ təyin olunmayıb.' }, { status: 503 });

  const jar = await cookies();

  // Əvvəlki ödənişi artıq təsdiqlənib, qeydiyyat gözləyirsə — təkrar ödəniş istəmə.
  const old = jar.get('sn_claim')?.value;
  if (old) {
    const { data: prev } = await db()
      .from('payments')
      .select('id')
      .eq('claim_hash', sha256(old))
      .eq('status', 'paid')
      .is('profile_id', null)
      .maybeSingle();
    if (prev) return NextResponse.json({ redirectUrl: '/qeydiyyat' });
  }

  const token = randomToken();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

  const { data: pay, error } = await db()
    .from('payments')
    .insert({ provider: provider.name, amount_azn: price, currency: 'AZN', claim_hash: sha256(token) })
    .select('id')
    .single();
  if (error || !pay) return NextResponse.json({ error: 'Ödəniş yaradıla bilmədi.' }, { status: 500 });

  try {
    const res = await provider.createCheckout({
      paymentId: pay.id,
      amountAzn: price,
      currency: 'AZN',
      returnUrl: `${site}/odenis/qayit`,
      webhookUrl: `${site}/api/payment/webhook`,
      description: 'studynotes.az — birdəfəlik giriş paketi',
    });
    await db().from('payments').update({ provider_ref: res.providerRef }).eq('id', pay.id);

    jar.set('sn_claim', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 60,
    });
    return NextResponse.json({ redirectUrl: res.redirectUrl });
  } catch (e) {
    await db().from('payments').update({ status: 'failed' }).eq('id', pay.id).eq('status', 'pending');
    const msg =
      e instanceof PaymentNotConfiguredError
        ? 'Ödəniş sistemi hələ qoşulmayıb.'
        : 'Ödəniş səhifəsi açıla bilmədi. Yenidən cəhd edin.';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
