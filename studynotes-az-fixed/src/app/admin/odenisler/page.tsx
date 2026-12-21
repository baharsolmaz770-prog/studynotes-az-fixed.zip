import { db } from '@/lib/supabase/admin';
import { getPriceAzn, getProvider } from '@/lib/payments';
import { savePrice } from '../actions';
import Flash from '@/components/Flash';
import { fmtDate, num } from '@/lib/utils';

const STATUS: Record<string, [string, string]> = {
  paid: ['Uğurlu', 'bg-green-100 text-green-700'],
  pending: ['Gözləyir', 'bg-amber-100 text-amber-700'],
  failed: ['Uğursuz', 'bg-red-100 text-red-700'],
  cancelled: ['Ləğv edilib', 'bg-slate-100 text-slate-600'],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; err?: string; ok?: string }> }) {
  const { status, err, ok } = await searchParams;
  let q = db().from('payments').select('*, profiles(first_name, last_name, student_code)').order('created_at', { ascending: false }).limit(300);
  if (status && STATUS[status]) q = q.eq('status', status);
  const { data } = await q;
  const rows = (data ?? []) as unknown as Array<{
    id: string; provider: string; provider_ref: string | null; amount_azn: number; status: string; created_at: string; paid_at: string | null;
    profile_id: string | null; profiles: { first_name: string; last_name: string; student_code: string } | null;
  }>;
  const price = await getPriceAzn();
  const provider = getProvider();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Ödənişlər</h1>
      <Flash err={err} ok={ok} />
      <div className="grid gap-6 md:grid-cols-2">
        <form action={savePrice} className="card">
          <h2 className="text-lg">Birdəfəlik giriş qiyməti</h2>
          <label className="label mt-3">Qiymət (₼)</label>
          <input name="price" defaultValue={price.toFixed(2)} inputMode="decimal" className="input max-w-[160px]" />
          <button className="btn-primary mt-3">Yadda saxla</button>
          <p className="mt-2 text-xs text-slate-500">Qiymət 0 olduqda ödəniş başladıla bilməz.</p>
        </form>
        <div className="card">
          <h2 className="text-lg">Ödəniş provayderi</h2>
          <p className="mt-3 text-sm">
            Status:{' '}
            {provider.isConfigured()
              ? <span className="badge bg-green-100 text-green-700">Qoşulub: {provider.name}</span>
              : <span className="badge bg-red-100 text-red-700">Qoşulmayıb</span>}
          </p>
          {!provider.isConfigured() && <p className="mt-2 text-xs text-slate-500">README-dəki “Ödəniş provayderinin qoşulması” bölməsinə bax.</p>}
        </div>
      </div>

      <div className="flex gap-2 text-sm">
        <a href="/admin/odenisler" className="btn-light !py-1.5">Hamısı</a>
        {Object.entries(STATUS).map(([k, [l]]) => <a key={k} href={`/admin/odenisler?status=${k}`} className="btn-light !py-1.5">{l}</a>)}
      </div>

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[820px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">Ödəniş ID</th><th className="th">Provayder ref.</th><th className="th">Məbləğ</th><th className="th">Status</th><th className="th">Bağlandığı hesab</th><th className="th">Yaradılıb</th><th className="th">Ödənilib</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td className="td text-slate-500" colSpan={7}>Ödəniş yoxdur.</td></tr>}
            {rows.map((p) => {
              const [label, cls] = STATUS[p.status] ?? [p.status, 'bg-slate-100'];
              return (
                <tr key={p.id}>
                  <td className="td font-mono text-xs">{p.id.slice(0, 8)}</td>
                  <td className="td font-mono text-xs">{p.provider_ref ?? '—'}</td>
                  <td className="td">{num(p.amount_azn).toFixed(2)} ₼</td>
                  <td className="td"><span className={`badge ${cls}`}>{label}</span></td>
                  <td className="td">{p.profiles ? <a className="text-navy-800 hover:underline" href={`/admin/shagirdler/${p.profile_id}`}>{p.profiles.first_name} {p.profiles.last_name} ({p.profiles.student_code})</a> : <span className="text-slate-400">{p.status === 'paid' ? 'Qeydiyyat gözlənilir' : '—'}</span>}</td>
                  <td className="td text-xs">{fmtDate(p.created_at)}</td>
                  <td className="td text-xs">{fmtDate(p.paid_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
