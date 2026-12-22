import { db } from '@/lib/supabase/admin';
import { num } from '@/lib/utils';

export default async function Page() {
  const sb = db();
  const head = { count: 'exact' as const, head: true };
  const [students, paid, pending, exams, attempts, paidRows] = await Promise.all([
    sb.from('profiles').select('id', head).eq('role', 'student'),
    sb.from('payments').select('id', head).eq('status', 'paid'),
    sb.from('payments').select('id', head).eq('status', 'pending'),
    sb.from('exams').select('id', head),
    sb.from('exam_results').select('id', head),
    sb.from('payments').select('amount_azn').eq('status', 'paid'),
  ]);
  const revenue = (paidRows.data ?? []).reduce((s, r) => s + num(r.amount_azn), 0);
  const cards: [string, string][] = [
    ['Şagirdlər', String(students.count ?? 0)],
    ['Uğurlu ödənişlər', String(paid.count ?? 0)],
    ['Gözləyən ödənişlər', String(pending.count ?? 0)],
    ['Ümumi gəlir', `${revenue.toFixed(2)} ₼`],
    ['Sınaqlar', String(exams.count ?? 0)],
    ['Təhvil verilmiş imtahanlar', String(attempts.count ?? 0)],
  ];
  return (
    <div>
      <h1 className="text-2xl">İcmal</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([l, v]) => (
          <div key={l} className="card"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{l}</p><p className="mt-2 text-3xl font-extrabold text-navy-900">{v}</p></div>
        ))}
      </div>
    </div>
  );
}
