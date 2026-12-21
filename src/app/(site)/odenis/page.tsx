import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import PricingCard from '@/components/PricingCard';
import { db } from '@/lib/supabase/admin';
import { sha256 } from '@/lib/utils';
import { getSessionProfile } from '@/lib/auth';

export const metadata = { title: 'Ödəniş — studynotes.az' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const me = await getSessionProfile();
  if (me) redirect(me.role === 'admin' ? '/admin' : '/panel');

  // Ödənişi təsdiqlənib, qeydiyyatı yarımçıq qalıbsa → birbaşa qeydiyyata
  const token = (await cookies()).get('sn_claim')?.value;
  if (token) {
    const { data } = await db().from('payments').select('id').eq('claim_hash', sha256(token)).eq('status', 'paid').is('profile_id', null).maybeSingle();
    if (data) redirect('/qeydiyyat');
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-center text-3xl sm:text-4xl">Giriş paketini al</h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
        Əvvəl ödəniş edirsən, ödəniş təsdiqləndikdən sonra qeydiyyat səhifəsi açılır.
      </p>
      <div className="mt-10"><PricingCard /></div>
    </section>
  );
}
