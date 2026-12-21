import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import RegisterForm from '@/components/RegisterForm';
import { db } from '@/lib/supabase/admin';
import { sha256 } from '@/lib/utils';
import { getSessionProfile } from '@/lib/auth';

export const metadata = { title: 'Qeydiyyat — studynotes.az' };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const me = await getSessionProfile();
  if (me) redirect(me.role === 'admin' ? '/admin' : '/panel');

  const sp = await searchParams;
  const token = sp.k || (await cookies()).get('sn_claim')?.value || '';
  if (!token) redirect('/odenis');

  const { data: pay } = await db()
    .from('payments').select('id').eq('claim_hash', sha256(token)).eq('status', 'paid').is('profile_id', null).maybeSingle();
  if (!pay) redirect('/odenis');

  return (
    <section className="mx-auto max-w-xl px-4 py-12">
      <div className="card">
        <p className="badge bg-green-100 text-green-700">✓ Ödəniş təsdiqləndi</p>
        <h1 className="mt-3 text-2xl">Qeydiyyatı tamamla</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Ödənişin bu hesaba bağlanacaq və giriş həmişəlik olacaq.</p>
        <RegisterForm token={token} />
        <p className="mt-5 rounded-lg bg-ice-50 p-3 text-xs text-slate-600">
          Qeydiyyatı sonradan tamamlamaq istəsən, bu səhifənin linkini saxla:
          <span className="mt-1 block break-all font-mono text-[11px] text-navy-800">/qeydiyyat?k={token}</span>
          Bu link yalnız sənə məxsusdur, başqası ilə paylaşma.
        </p>
      </div>
    </section>
  );
}
