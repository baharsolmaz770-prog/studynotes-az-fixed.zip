import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/supabase/admin';
import { toggleStudent } from '../../actions';
import { aggregate, pct, recommendations, type ResultRow } from '@/lib/stats';
import { ProgressLine } from '@/components/Charts';
import { fmtDate, fmtDuration, num } from '@/lib/utils';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = db();
  const { data: p } = await sb.from('profiles').select('*').eq('id', id).eq('role', 'student').maybeSingle();
  if (!p) notFound();
  const [{ data: pay }, { data: res }] = await Promise.all([
    sb.from('payments').select('*').eq('profile_id', id).maybeSingle(),
    sb.from('exam_results').select('*, exams(title, category)').eq('profile_id', id).order('created_at', { ascending: true }),
  ]);
  const results = (res ?? []) as unknown as ResultRow[];
  const agg = aggregate(results);

  return (
    <div className="space-y-6">
      <Link href="/admin/shagirdler" className="text-sm text-slate-500 hover:underline">← Şagirdlər</Link>
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl">{p.first_name} {p.last_name}</h1>
            <p className="text-sm text-slate-500">ID: <span className="font-mono">{p.student_code}</span> · {p.grade}-ci sinif · {p.phone} · {p.email}</p>
            <p className="mt-1 text-xs text-slate-500">Qeydiyyat: {fmtDate(p.created_at)}</p>
          </div>
          <form action={toggleStudent}>
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={String(!p.is_active)} />
            <button className={p.is_active ? 'btn-danger' : 'btn-primary'}>{p.is_active ? 'Hesabı deaktiv et' : 'Hesabı aktiv et'}</button>
          </form>
        </div>
        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
          <b>Ödəniş:</b>{' '}
          {pay ? <>{pay.status === 'paid' ? '✓ Ödənilib' : pay.status} · {num(pay.amount_azn).toFixed(2)} ₼ · provayder: {pay.provider} · ID: <span className="font-mono text-xs">{pay.provider_ref ?? pay.id}</span> · {fmtDate(pay.paid_at)}</> : 'Ödəniş bağlanmayıb'}
        </div>
      </div>

      {agg && (
        <div className="card">
          <h2 className="mb-3 text-lg">Statistika</h2>
          <p className="text-sm">Sınaq sayı: <b>{agg.count}</b> · Orta: <b>{agg.avgPercent}%</b> · Ən yüksək: <b>{agg.best.percent}%</b> · Ən son: <b>{agg.last.percent}%</b></p>
          {agg.count > 1 && <div className="mt-3"><ProgressLine data={agg.progress} /></div>}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{recommendations(agg.topics).map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      )}

      <div className="card overflow-x-auto !p-0">
        <h2 className="p-5 pb-2 text-lg">Nəticələr</h2>
        <table className="w-full min-w-[640px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">Sınaq</th><th className="th">Tarix</th><th className="th">Bal</th><th className="th">D/S/B</th><th className="th">Vaxt</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {results.length === 0 && <tr><td className="td text-slate-500" colSpan={5}>Nəticə yoxdur.</td></tr>}
            {[...results].reverse().map((r) => (
              <tr key={r.id}><td className="td">{r.exams?.title}</td><td className="td">{fmtDate(r.created_at)}</td><td className="td font-bold">{num(r.total_score)}/{num(r.max_score)} ({pct(r)}%)</td><td className="td">{r.correct}/{r.wrong}/{r.blank}</td><td className="td">{fmtDuration(r.duration_seconds)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
