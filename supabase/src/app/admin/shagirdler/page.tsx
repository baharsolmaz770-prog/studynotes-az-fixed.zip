import Link from 'next/link';
import { db } from '@/lib/supabase/admin';
import { toggleStudent } from '../actions';
import { fmtDate } from '@/lib/utils';

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  let query = db().from('profiles').select('id, student_code, first_name, last_name, grade, phone, email, is_active, created_at, payments(status)').eq('role', 'student').order('created_at', { ascending: false }).limit(300);
  const term = (q ?? '').trim().replace(/[,()%]/g, ' ');
  if (term) {
    const t = `%${term}%`;
    query = query.or(`first_name.ilike.${t},last_name.ilike.${t},email.ilike.${t},phone.ilike.${t},student_code.ilike.${t}`);
  }
  const { data } = await query;
  const rows = (data ?? []) as unknown as Array<{
    id: string; student_code: string; first_name: string; last_name: string; grade: number | null; phone: string | null;
    email: string; is_active: boolean; created_at: string; payments: { status: string }[] | { status: string } | null;
  }>;

  return (
    <div>
      <h1 className="text-2xl">Şagirdlər</h1>
      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Ad, soyad, e-mail, telefon və ya ID" className="input max-w-md" />
        <button className="btn-primary">Axtar</button>
      </form>
      <div className="card mt-6 overflow-x-auto !p-0">
        <table className="w-full min-w-[820px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">ID</th><th className="th">Ad Soyad</th><th className="th">Sinif</th><th className="th">Əlaqə</th><th className="th">Ödəniş</th><th className="th">Status</th><th className="th">Tarix</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td className="td text-slate-500" colSpan={8}>Şagird tapılmadı.</td></tr>}
            {rows.map((s) => {
              const pay = Array.isArray(s.payments) ? s.payments[0] : s.payments;
              return (
                <tr key={s.id}>
                  <td className="td font-mono text-xs">{s.student_code}</td>
                  <td className="td font-medium"><Link href={`/admin/shagirdler/${s.id}`} className="text-navy-800 hover:underline">{s.first_name} {s.last_name}</Link></td>
                  <td className="td">{s.grade ?? '—'}</td>
                  <td className="td text-xs">{s.phone}<br />{s.email}</td>
                  <td className="td"><span className={`badge ${pay?.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{pay?.status === 'paid' ? 'Ödənilib' : 'Yoxdur'}</span></td>
                  <td className="td"><span className={`badge ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s.is_active ? 'Aktiv' : 'Deaktiv'}</span></td>
                  <td className="td text-xs">{fmtDate(s.created_at)}</td>
                  <td className="td">
                    <form action={toggleStudent}>
                      <input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={String(!s.is_active)} />
                      <button className="btn-outline !py-1.5 !text-xs">{s.is_active ? 'Deaktiv et' : 'Aktiv et'}</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
