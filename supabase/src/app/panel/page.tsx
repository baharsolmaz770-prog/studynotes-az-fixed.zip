import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { loadResults } from '@/lib/queries';
import { aggregate, pct } from '@/lib/stats';
import { fmtDate, num } from '@/lib/utils';

export default async function Page() {
  const me = await requireStudent();
  const results = await loadResults(me.id);
  const agg = aggregate(results);

  return (
    <div className="space-y-6">
      <div className="card bg-gradient-to-r from-navy-900 to-navy-700 text-white">
        <h1 className="text-2xl !text-white">Salam, {me.first_name}!</h1>
        <p className="mt-1 text-sm text-slate-200">
          {me.grade ? `${me.grade}-ci sinif · ` : ''}Şagird ID: <span className="font-mono font-semibold">{me.student_code}</span>
        </p>
        <Link href="/panel/sinaqlar" className="btn mt-4 bg-sky-400 text-navy-950 hover:bg-sky-300">Sınaq həll et</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Həll edilmiş sınaq" value={agg ? String(agg.count) : '0'} />
        <Stat label="Ən yüksək nəticə" value={agg ? `${num(agg.best.result.total_score)}/${num(agg.best.result.max_score)}` : '—'} sub={agg ? `${agg.best.percent}%` : undefined} />
        <Stat label="Son sınağın nəticəsi" value={agg ? `${num(agg.last.result.total_score)}/${num(agg.last.result.max_score)}` : '—'} sub={agg ? `${agg.last.percent}%` : undefined} />
        <Stat label="Orta bal göstəricisi" value={agg ? `${agg.avgPercent}%` : '—'} />
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg">Son sınaqlar</h2>
        {results.length === 0 ? (
          <p className="text-sm text-slate-500">Hələ sınaq həll etməmisən.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {[...results].reverse().slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-3 text-sm">
                <div><p className="font-semibold">{r.exams?.title}</p><p className="text-xs text-slate-500">{fmtDate(r.created_at)}</p></div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-navy-800">{num(r.total_score)}/{num(r.max_score)} ({pct(r)}%)</span>
                  <Link href={`/panel/netice/${r.attempt_id}`} className="btn-light !py-1.5">Ətraflı</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-navy-900">{value}</p>
      {sub && <p className="text-sm text-slate-500">{sub}</p>}
    </div>
  );
}
