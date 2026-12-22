import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { db } from '@/lib/supabase/admin';
import { sha256 } from '@/lib/utils';
import { syncPendingPayment } from '@/lib/payments';
import AutoRefresh from '@/components/AutoRefresh';

export const dynamic = 'force-dynamic';

/** Provayderdən qayıdış. Bu səhifə ödənişi TƏSDİQLƏMİR — yalnız bazadakı (webhook/status sorğusu ilə yazılan) statusu göstərir. */
export default async function Page() {
  const token = (await cookies()).get('sn_claim')?.value;
  const { data: pay } = token
    ? await db().from('payments').select('id, provider, provider_ref, status, profile_id').eq('claim_hash', sha256(token)).maybeSingle()
    : { data: null };

  if (!pay)
    return (
      <Box title="Ödəniş tapılmadı">
        <p>Bu brauzerdə aktiv ödəniş sessiyası yoxdur.</p>
        <Link href="/odenis" className="btn-primary mt-5">Ödəniş səhifəsinə qayıt</Link>
      </Box>
    );

  const status = await syncPendingPayment(pay);

  if (status === 'paid') {
    if (!pay.profile_id) redirect('/qeydiyyat');
    return (
      <Box title="Hesabınız artıq yaradılıb">
        <Link href="/daxil-ol" className="btn-primary mt-5">Daxil ol</Link>
      </Box>
    );
  }
  if (status === 'failed' || status === 'cancelled')
    return (
      <Box title="Ödəniş tamamlanmadı">
        <p>Ödəniş uğursuz oldu və ya ləğv edildi. Kartdan pul çıxıbsa, bir neçə dəqiqə gözləyib bu səhifəni yeniləyin.</p>
        <Link href="/odenis" className="btn-primary mt-5">Yenidən cəhd et</Link>
      </Box>
    );

  return (
    <Box title="Ödənişiniz yoxlanılır…">
      <AutoRefresh />
      <p>Bank təsdiqini gözləyirik. Səhifəni bağlamayın — təsdiq gəldikdə qeydiyyat səhifəsi avtomatik açılacaq.</p>
      <p className="mt-2 text-sm text-slate-500">Səhifəni bağlasanız belə, ödəniş itmir: bu brauzerdə yenidən açdıqda qeydiyyatı davam etdirə bilərsiniz.</p>
    </Box>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-lg px-4 py-20">
      <div className="card text-center">
        <h1 className="text-2xl">{title}</h1>
        <div className="mt-3 flex flex-col items-center text-slate-600">{children}</div>
      </div>
    </section>
  );
}
