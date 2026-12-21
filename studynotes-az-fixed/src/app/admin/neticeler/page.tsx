import Link from 'next/link';
import { db } from '@/lib/supabase/admin';
import { fmtDate, fmtDuration, num, CATEGORY_LABEL } from '@/lib/utils';

export default async function Page({ searchParams }: { searchParams: Promise<{ exam?: string }> }) {
  const { exam } = await searchParams;
  const sb = db();
  let q = sb.from('exam_results')
    .select('id, total_score, max_score, correct, wrong, blank, accuracy, duration_seconds, created_at, subject_breakdown, profile_id, exam_id, profiles(first_name, last_name, student_code), exams(title, category)')
    .order('created_at', { ascending: false }).limit(300);
  if (exam) q = q.eq('exam_id', exam);
  const [{ data }, { data: exams }] = await Promise.all([q, sb.from('exams').select('id, title').order('title')]);
  const rows = (data ?? []) as unknown as Array<{
    id: string; total_score: number; max_score: number; correct: number; wrong: number; blank: number; accuracy: number;
    duration_seconds: number; created_at: string; profile_id: string;
    subject_breakdown: Record<string, { name: string; score: number; max: number }>;
    profiles: { first_name: string; last_name: string; student_code: string } | null;
    exams: { title: string; category: string } | null;
  }>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Nəticələr</h1>
        <a href="/api/admin/export/results" className="btn-primary">CSV / Excel ixrac</a>
      </div>
      <form className="mt-4 flex gap-2">
        <select name="exam" defaultValue={exam ?? ''} className="input max-w-sm">
          <option value="">Bütün sınaqlar</option>
          {(exams ?? []).map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
        <button className="btn-light">Filtrlə</button>
      </form>
      <div className="card mt-6 overflow-x-auto !p-0">
        <table className="w-full min-w-[900px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">Şagird</th><th className="th">Sınaq</th><th className="th">Tarix</th><th className="th">Bal</th><th className="th">Fənlər üzrə</th><th className="th">D/S/B</th><th className="th">Dəqiqlik</th><th className="th">Vaxt</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td className="td text-slate-500" colSpan={8}>Nəticə yoxdur.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td"><Link href={`/admin/shagirdler/${r.profile_id}`} className="text-navy-800 hover:underline">{r.profiles?.first_name} {r.profiles?.last_name}</Link><br /><span className="font-mono text-[11px] text-slate-500">{r.profiles?.student_code}</span></td>
                <td className="td">{r.exams?.title}<br /><span className="text-[11px] text-slate-500">{CATEGORY_LABEL[r.exams?.category ?? '']}</span></td>
                <td className="td text-xs">{fmtDate(r.created_at)}</td>
                <td className="td font-bold">{num(r.total_score)}/{num(r.max_score)}</td>
                <td className="td text-xs">{Object.values(r.subject_breakdown ?? {}).map((s) => <div key={s.name}>{s.name}: {s.score}/{s.max}</div>)}</td>
                <td className="td">{r.correct}/{r.wrong}/{r.blank}</td>
                <td className="td">{num(r.accuracy)}%</td>
                <td className="td text-xs">{fmtDuration(r.duration_seconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
