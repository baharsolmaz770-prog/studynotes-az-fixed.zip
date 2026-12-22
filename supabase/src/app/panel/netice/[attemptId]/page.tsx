import Link from 'next/link';
import { dim } from '@/lib/dim';
import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { db, publicStorageUrl } from '@/lib/supabase/admin';
import { loadResults } from '@/lib/queries';
import { pct, recommendations, type ResultRow } from '@/lib/stats';
import { AnswersPie, ProgressLine, SubjectBars, TopicBars } from '@/components/Charts';
import { fmtDate, fmtDuration, num } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type Opt = { id: string; label: string; body: string; is_correct: boolean };
type Q = {
  id: string; body: string; image_path: string | null; points: number | string; position: number; explanation: string | null;
  subjects: { name: string; sort: number } | null; topics: { name: string } | null; answer_options: Opt[];
};

async function DimCard({ attemptId, examId }: { attemptId: string; examId: string }) {
  const [{ data: qs }, { data: ans }] = await Promise.all([
    db().from('questions').select('id, kind, subjects(code, name)').eq('exam_id', examId),
    db().from('student_answers').select('question_id, option_id, text_answer, fraction, answer_options(is_correct)').eq('attempt_id', attemptId),
  ]);
  const by = new Map((ans ?? []).map((a: any) => [a.question_id, a]));
  let pending = false;
  const list = dim((qs ?? []).map((q: any) => {
    const a: any = by.get(q.id);
    if (q.kind === 'written' && a?.text_answer?.trim() && a.fraction == null) pending = true;
    return { code: q.subjects.code, name: q.subjects.name, kind: q.kind, fraction: q.kind === 'closed' ? (a?.answer_options?.is_correct ? 1 : 0) : Number(a?.fraction ?? 0) };
  }));
  return (
    <div className="card border-2 border-violet-300">
      <h2 className="text-lg">DİM balı: {Math.round(list.reduce((s, x) => s + x.score, 0) * 100) / 100} / 300</h2>
      {list.map((x) => <p key={x.name}>{x.name}: {x.score} / 100{x.approx && ' (təxmini)'}</p>)}
      {pending && <p className="mt-2 text-amber-700">Bu, yoxlanılan suallar üzrə baldır. Yazılı tapşırıqlar müəllim yoxlamasını gözləyir.</p>}
    </div>
  );
}

export default async function Page({ params }: { params: Promise<{ attemptId: string }> }) {
  const me = await requireStudent();
  const { attemptId } = await params;
  const sb = db();

  const { data: attempt } = await sb.from('exam_attempts').select('*').eq('id', attemptId).eq('profile_id', me.id).maybeSingle();
  if (!attempt) notFound();
  if (attempt.status === 'in_progress') redirect(`/imtahan/${attemptId}`);

  const { gradeAttempt } = await import('@/lib/grading');
  await gradeAttempt(attemptId); // idempotent: nəticə yoxdursa yaradır

  const { data: resRaw } = await sb.from('exam_results').select('*, exams(title, category)').eq('attempt_id', attemptId).eq('profile_id', me.id).single();
  const r = resRaw as unknown as ResultRow;

  // Düzgün cavablar yalnız təhvildən SONRA oxunur
  const { data: qRaw } = await sb
    .from('questions')
    .select('id, body, image_path, points, position, explanation, subjects(name, sort), topics(name), answer_options(id, label, body, is_correct)')
    .eq('exam_id', attempt.exam_id)
    .order('position', { ascending: true });
  const questions = ((qRaw ?? []) as unknown as Q[]).sort((a, b) => (a.subjects?.sort ?? 0) - (b.subjects?.sort ?? 0) || a.position - b.position);

  const { data: ans } = await sb.from('student_answers').select('question_id, option_id').eq('attempt_id', attemptId);
  const chosen = new Map((ans ?? []).map((a) => [a.question_id, a.option_id as string | null]));

  const all = await loadResults(me.id);
  const subjects = Object.values(r.subject_breakdown);
  const topics = Object.values(r.topic_breakdown).sort((a, b) => a.percent - b.percent);
  const isBuraxilis = r.exams?.category === 'buraxilis';

  return (
    <div className="space-y-6">
      <div>
        <Link href="/panel/neticelerim" className="text-sm text-slate-500 hover:underline">← Nəticələrim</Link>
        <h1 className="mt-1 text-2xl">{r.exams?.title}</h1>
        <p className="text-sm text-slate-500">{fmtDate(r.created_at)}</p>
      </div>

      <div className="card bg-gradient-to-r from-navy-900 to-navy-700 text-white">
        <p className="text-sm text-slate-200">Topladığın bal</p>
        <p className="text-5xl font-extrabold">{num(r.total_score)} <span className="text-2xl font-semibold text-slate-300">/ {num(r.max_score)}</span></p>
        <p className="mt-1 text-sm text-sky-200">{pct(r)}% {isBuraxilis ? '· Ümumi nəticə' : ''}</p>
      </div>

      {isBuraxilis && <DimCard attemptId={attemptId} examId={attempt.exam_id} />}

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Tile label="Düzgün" value={r.correct} cls="text-green-600" />
        <Tile label="Səhv" value={r.wrong} cls="text-red-600" />
        <Tile label="Boş" value={r.blank} cls="text-slate-500" />
        <Tile label="Dəqiqlik" value={`${num(r.accuracy)}%`} />
        <Tile label="Maks. bal" value={num(r.max_score)} />
        <Tile label="Sərf olunan vaxt" value={fmtDuration(r.duration_seconds)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card"><h2 className="mb-2 text-lg">Cavabların bölgüsü</h2><AnswersPie correct={r.correct} wrong={r.wrong} blank={r.blank} /></div>
        <div className="card"><h2 className="mb-2 text-lg">Fənlər üzrə nəticə</h2><SubjectBars data={subjects.map((s) => ({ name: s.name, score: s.score, max: s.max }))} /></div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-3 text-lg">{isBuraxilis ? 'Fənlər üzrə cədvəl' : 'Fənn üzrə nəticə'}</h2>
        <table className="w-full min-w-[520px]">
          <thead><tr className="border-b"><th className="th">Fənn</th><th className="th text-right">Toplanan bal</th><th className="th text-right">Maksimum</th><th className="th text-right">Düzgün</th><th className="th text-right">Səhv</th><th className="th text-right">Boş</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {subjects.map((s) => (
              <tr key={s.name}><td className="td font-medium">{s.name}</td><td className="td text-right font-bold text-navy-800">{s.score}</td><td className="td text-right">{s.max}</td><td className="td text-right text-green-600">{s.correct}</td><td className="td text-right text-red-600">{s.wrong}</td><td className="td text-right text-slate-500">{s.blank}</td></tr>
            ))}
            {isBuraxilis && (
              <tr className="bg-ice-50 font-bold"><td className="td">Ümumi</td><td className="td text-right">{num(r.total_score)}</td><td className="td text-right">{num(r.max_score)}</td><td className="td text-right">{r.correct}</td><td className="td text-right">{r.wrong}</td><td className="td text-right">{r.blank}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg">Mövzular üzrə analiz</h2>
        <TopicBars data={topics.map((t) => ({ name: `${t.subjectName} — ${t.topicName}`, percent: t.percent }))} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px]">
            <thead><tr className="border-b"><th className="th">Mövzu</th><th className="th text-right">Düzgün %</th><th className="th text-right">Səhv sayı</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {topics.map((t) => (
                <tr key={t.subjectName + t.topicName}>
                  <td className="td">{t.subjectName} — {t.topicName}</td>
                  <td className={`td text-right font-bold ${t.percent >= 75 ? 'text-green-600' : t.percent >= 50 ? 'text-sky-600' : 'text-red-600'}`}>{t.percent}%</td>
                  <td className="td text-right">{t.wrong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card bg-ice-50">
        <h2 className="mb-2 text-lg">Tövsiyələr</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">{recommendations(topics).map((t) => <li key={t}>{t}</li>)}</ul>
      </div>

      <div className="card">
        <h2 className="mb-2 text-lg">Əvvəlki sınaqlarla müqayisə</h2>
        {all.length > 1 ? (
          <ProgressLine data={all.map((x, i) => ({ label: `#${i + 1}`, title: x.exams?.title ?? '', percent: pct(x) }))} />
        ) : <p className="text-sm text-slate-600">Bu, ilk sınağındır. Müqayisəli qrafik bir neçə sınaqdan sonra aktivləşəcək.</p>}
      </div>

      <div>
        <h2 className="mb-3 text-lg">Sual-sual analiz</h2>
        <div className="space-y-4">
          {questions.map((q, i) => {
            const sel = chosen.get(q.id) ?? null;
            const correct = q.answer_options.find((o) => o.is_correct);
            const state = !sel ? 'blank' : sel === correct?.id ? 'right' : 'wrong';
            const img = publicStorageUrl('question-images', q.image_path);
            const frame = state === 'right' ? 'border-green-300 bg-green-50' : state === 'wrong' ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white';
            return (
              <div key={q.id} className={`rounded-2xl border p-5 ${frame}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-600">Sual {i + 1} · {q.subjects?.name} · {q.topics?.name ?? 'Mövzusuz'}</span>
                  <span className={`badge ${state === 'right' ? 'bg-green-600 text-white' : state === 'wrong' ? 'bg-red-600 text-white' : 'bg-slate-400 text-white'}`}>
                    {state === 'right' ? `Düzgün · +${num(q.points)} bal` : state === 'wrong' ? 'Səhv · 0 bal' : `Boş · 0/${num(q.points)} bal`}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm font-medium text-slate-900">{q.body}</p>
                {img && /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="mt-3 max-h-72 rounded-lg border" />}
                <ul className="mt-3 space-y-1.5 text-sm">
                  {[...q.answer_options].sort((a, b) => a.label.localeCompare(b.label)).map((o) => {
                    const isSel = o.id === sel;
                    const cls = o.is_correct ? 'border-green-500 bg-green-100 text-green-900' : isSel ? 'border-red-500 bg-red-100 text-red-900' : 'border-transparent';
                    return (
                      <li key={o.id} className={`flex gap-2 rounded-lg border px-3 py-1.5 ${cls}`}>
                        <b>{o.label}.</b><span className="flex-1">{o.body}</span>
                        {isSel && <span className="text-xs font-semibold">Sənin cavabın</span>}
                        {o.is_correct && <span className="text-xs font-semibold">Düzgün cavab</span>}
                      </li>
                    );
                  })}
                </ul>
                {!sel && <p className="mt-2 text-xs text-slate-500">Bu sual boş buraxılıb. Düzgün cavab: <b>{correct?.label}</b></p>}
                {q.explanation && <div className="mt-3 rounded-lg bg-white/70 p-3 text-sm"><b>İzah: </b>{q.explanation}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, cls = 'text-navy-900' }: { label: string; value: string | number; cls?: string }) {
  return (
    <div className="card !p-4"><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-xl font-extrabold ${cls}`}>{value}</p></div>
  );
}
