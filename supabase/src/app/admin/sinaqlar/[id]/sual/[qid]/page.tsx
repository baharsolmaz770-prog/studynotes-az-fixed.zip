import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, publicStorageUrl } from '@/lib/supabase/admin';
import QuestionForm, { type SubjectOpt } from '@/components/QuestionForm';
import Flash from '@/components/Flash';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string; qid: string }>; searchParams: Promise<{ err?: string }> }) {
  const { id, qid } = await params;
  const { err } = await searchParams;
  const sb = db();
  const [{ data: exam }, { data: q }, { data: subjRaw }] = await Promise.all([
    sb.from('exams').select('id, category, subject_id').eq('id', id).maybeSingle(),
    sb.from('questions').select('*, answer_options(label, body, is_correct)').eq('id', qid).eq('exam_id', id).maybeSingle(),
    sb.from('subjects').select('id, name, topics(id, name)').order('sort'),
  ]);
  if (!exam || !q) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/admin/sinaqlar/${id}`} className="text-sm text-slate-500 hover:underline">← Sınağa qayıt</Link>
      <h1 className="text-2xl">Sualı redaktə et</h1>
      <Flash err={err} />
      <div className="card">
        <QuestionForm
          examId={id}
          subjects={(subjRaw ?? []) as unknown as SubjectOpt[]}
          lockedSubjectId={exam.category === 'ferdi' ? exam.subject_id : null}
          q={{
            id: q.id, body: q.body, subject_id: q.subject_id, topic_id: q.topic_id, points: Number(q.points),
            explanation: q.explanation, position: q.position, image_url: publicStorageUrl('question-images', q.image_path),
            options: q.answer_options,
          }}
        />
      </div>
    </div>
  );
}
