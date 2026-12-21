import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { loadResults } from '@/lib/queries';
import { pct } from '@/lib/stats';
import { CATEGORY_LABEL, fmtDate, fmtDuration, num } from '@/lib/utils';

export default async function Page() {
  const me = await requireStudent();
  const results = (await loadResults(me.id)).reverse();
  return (
    <div>
      <h1 className="text-2xl">Nəticələrim</h1>
      <div className="card mt-6 overflow-x-auto !p-0">
        {results.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Hələ nəticə yoxdur.</p>
        ) : (
          <table className="w-full min-w-[640px]">
            <thead className="border-b bg-slate-50">
              <tr><th className="th">Sınaq</th><th className="th">Kateqoriya</th><th className="th">Tarix</th><th className="th">Bal</th><th className="th">Düz/Səhv/Boş</th><th className="th">Vaxt</th><th className="th" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="td font-medium">{r.exams?.title}</td>
                  <td className="td">{CATEGORY_LABEL[r.exams?.category ?? ''] ?? ''}</td>
                  <td className="td">{fmtDate(r.created_at)}</td>
                  <td className="td font-bold text-navy-800">{num(r.total_score)}/{num(r.max_score)} <span className="font-normal text-slate-500">({pct(r)}%)</span></td>
                  <td className="td">{r.correct}/{r.wrong}/{r.blank}</td>
                  <td className="td">{fmtDuration(r.duration_seconds)}</td>
                  <td className="td"><Link href={`/panel/netice/${r.attempt_id}`} className="btn-light !py-1.5">Ətraflı</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
