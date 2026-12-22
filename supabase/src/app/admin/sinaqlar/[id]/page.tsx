import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/supabase/admin';
import { deleteExam, deleteQuestion, setPublished, updateExam } from '../../actions';
import QuestionForm, { type SubjectOpt } from '@/components/QuestionForm';
import Flash from '@/components/Flash';
import { CATEGORY_LABEL, num } from '@/lib/utils';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ err?: string; ok?: string }> }) {
  const { id } = await params;
  const { err, ok } = await searchParams;
  const sb = db();
  const { data: exam } = await sb.from('exams').select('*, subjects(name)').eq('id', id).maybeSingle();
  if (!exam) notFound();

  const [{ data: subjRaw }, { data: qRaw }] = await Promise.all([
    sb.from('subjects').select('id, name, topics(id, name)').order('sort'),
    sb.from('questions').select('id, body, points, position, subject_id, subjects(name, sort), topics(name), answer_options(label, is_correct)').eq('exam_id', id).order('position'),
  ]);
  const subjects = (subjRaw ?? []) as unknown as SubjectOpt[];
  const questions = ((qRaw ?? []) as unknown as Array<{
    id: string; body: string; points: number; position: number; subject_id: string;
    subjects: { name: string; sort: number } | null; topics: { name: string } | null; answer_options: { label: string; is_correct: boolean }[];
  }>).sort((a, b) => (a.subjects?.sort ?? 0) - (b.subjects?.sort ?? 0) || a.position - b.position);

  // Fənn üzrə bal cəmi (hər fənn 100 bal olmalıdır)
  const totals = new Map<string, { name: string; sum: number; n: number }>();
  questions.forEach((q) => {
    const t = totals.get(q.subject_id) ?? { name: q.subjects?.name ?? '', sum: 0, n: 0 };
    t.sum += num(q.points); t.n += 1; totals.set(q.subject_id, t);
  });

  return (
    <div className="space-y-6">
      <Link href="/admin/sinaqlar" className="text-sm text-slate-500 hover:underline">← Sınaqlar</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">{exam.title}</h1>
          <p className="text-sm text-slate-500">{CATEGORY_LABEL[exam.category]}{exam.subjects ? ` · ${(exam.subjects as { name: string }).name}` : ''}</p>
        </div>
        <form action={setPublished}>
          <input type="hidden" name="id" value={id} /><input type="hidden" name="publish" value={String(!exam.is_published)} />
          <button className={exam.is_published ? 'btn-outline' : 'btn-primary'}>{exam.is_published ? 'Gizlət' : 'Yayımla'}</button>
        </form>
      </div>
      <Flash err={err} ok={ok} />

      <div className="grid gap-6 lg:grid-cols-2">
        <form action={updateExam} encType="multipart/form-data" className="card space-y-3">
          <h2 className="text-lg">Sınaq ayarları</h2>
          <input type="hidden" name="id" value={id} />
          <div><label className="label">Ad</label><input name="title" required defaultValue={exam.title} className="input" /></div>
          <div><label className="label">Təsvir</label><input name="description" defaultValue={exam.description ?? ''} className="input" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Vaxt (dəq, boş = limitsiz)</label><input name="duration_minutes" type="number" min={1} defaultValue={exam.duration_minutes ?? ''} className="input" /></div>
            <div><label className="label">Maks. cəhd (boş = limitsiz)</label><input name="max_attempts" type="number" min={1} defaultValue={exam.max_attempts ?? ''} className="input" /></div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <label className="label">PDF (şagirdə ayrıca göstərilə bilər; qiymətləndirməyə təsir etmir)</label>
            <input type="file" name="pdf" accept="application/pdf" className="input" />
            {exam.pdf_path && (
              <div className="mt-2 space-y-1 text-sm">
                <a href={`/api/exams/${id}/pdf`} target="_blank" className="text-navy-800 underline">Cari PDF-ə bax</a>
                <label className="flex items-center gap-1.5"><input type="checkbox" name="remove_pdf" /> PDF-i sil</label>
              </div>
            )}
            <label className="mt-2 flex items-center gap-1.5 text-sm"><input type="checkbox" name="pdf_visible" defaultChecked={exam.pdf_visible} /> Şagirdlərə göstər</label>
          </div>
          <button className="btn-primary">Yadda saxla</button>
        </form>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg">Bal yoxlaması</h2>
            {totals.size === 0 ? <p className="mt-2 text-sm text-slate-500">Hələ sual yoxdur.</p> : (
              <ul className="mt-3 space-y-1.5 text-sm">
                {[...totals.values()].map((t) => (
                  <li key={t.name} className="flex justify-between">
                    <span>{t.name} ({t.n} sual)</span>
                    <b className={Math.abs(t.sum - 100) < 0.005 ? 'text-green-600' : 'text-amber-600'}>{t.sum} / 100 bal</b>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-slate-500">Hər fənn üzrə cəm 100 olmalıdırsa, sualların ballarını buna uyğun təyin et. Sistem hesabı sualların real ballarına görə aparır.</p>
          </div>
          <form action={deleteExam} className="card">
            <h2 className="text-lg text-red-700">Təhlükəli zona</h2>
            <p className="mt-1 text-xs text-slate-500">Şagird nəticələri olan sınaq silinə bilməz — onu gizlət.</p>
            <input type="hidden" name="id" value={id} />
            <button className="btn-danger mt-3">Sınağı sil</button>
          </form>
        </div>
      </div>

      <div className="card overflow-x-auto !p-0">
        <h2 className="p-5 pb-2 text-lg">Suallar ({questions.length})</h2>
        <table className="w-full min-w-[640px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">№</th><th className="th">Sual</th><th className="th">Fənn / Mövzu</th><th className="th">Bal</th><th className="th">Düzgün</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {questions.length === 0 && <tr><td className="td text-slate-500" colSpan={6}>Sual yoxdur.</td></tr>}
            {questions.map((q) => (
              <tr key={q.id}>
                <td className="td">{q.position}</td>
                <td className="td max-w-xs truncate">{q.body}</td>
                <td className="td text-xs">{q.subjects?.name}<br />{q.topics?.name ?? 'Mövzusuz'}</td>
                <td className="td">{num(q.points)}</td>
                <td className="td font-bold">{q.answer_options.find((o) => o.is_correct)?.label ?? '—'}</td>
                <td className="td whitespace-nowrap">
                  <Link href={`/admin/sinaqlar/${id}/sual/${q.id}`} className="btn-light !py-1.5 !text-xs">Redaktə</Link>{' '}
                  <form action={deleteQuestion} className="inline"><input type="hidden" name="id" value={q.id} /><input type="hidden" name="exam_id" value={id} /><button className="btn-outline !py-1.5 !text-xs !text-red-600">Sil</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 className="mb-4 text-lg">Yeni sual əlavə et</h2>
        <QuestionForm examId={id} subjects={subjects} lockedSubjectId={exam.category === 'ferdi' ? exam.subject_id : null} />
      </div>
    </div>
  );
}
