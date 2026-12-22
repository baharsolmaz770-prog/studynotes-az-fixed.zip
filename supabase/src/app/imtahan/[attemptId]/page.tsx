import { notFound, redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { db, publicStorageUrl } from '@/lib/supabase/admin';
import ExamRunner, { type RunnerQuestion } from '@/components/ExamRunner';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ attemptId: string }> }) {
  const me = await requireStudent();
  const { attemptId } = await params;
  const sb = db();

  const { data: attempt } = await sb.from('exam_attempts').select('*, exams(title)').eq('id', attemptId).eq('profile_id', me.id).maybeSingle();
  if (!attempt) notFound();
  if (attempt.status === 'submitted') redirect(`/panel/netice/${attemptId}`);

  // Vaxt bitibsə: saxlanmış cavablarla avtomatik təhvil
  if (attempt.deadline_at && Date.now() > new Date(attempt.deadline_at).getTime() + 60_000) {
    const { gradeAttempt } = await import('@/lib/grading');
    await gradeAttempt(attemptId);
    redirect(`/panel/netice/${attemptId}`);
  }

  const { data: qs } = await sb
    .from('questions')
    .select('id, subject_id, kind, body, image_path, points, position, subjects(name, sort), topics(name), answer_options(id, label, body)')
    .eq('exam_id', attempt.exam_id)
    .order('position', { ascending: true });
  // DİQQƏT: is_correct sahəsi heç vaxt seçilmir.

  type Raw = {
    id: string; kind: string; subject_id: string; body: string; image_path: string | null; points: number | string; position: number;
    subjects: { name: string; sort: number } | null; topics: { name: string } | null;
    answer_options: { id: string; label: string; body: string }[];
  };
  const questions: RunnerQuestion[] = ((qs ?? []) as unknown as Raw[])
    .sort((a, b) => (a.subjects?.sort ?? 0) - (b.subjects?.sort ?? 0) || a.position - b.position)
    .map((q) => ({
      id: q.id,
      kind: q.kind,
      subjectId: q.subject_id,
      subjectName: q.subjects?.name ?? '',
      body: q.body,
      imageUrl: publicStorageUrl('question-images', q.image_path),
      points: Number(q.points),
      options: [...q.answer_options].sort((a, b) => a.label.localeCompare(b.label)),
    }));

  const { data: saved } = await sb.from('student_answers').select('question_id, option_id, flagged, text_answer').eq('attempt_id', attemptId);
  const answers: Record<string, string> = {};
  const flags: string[] = [];
  const texts: Record<string, string> = {};
  (saved ?? []).forEach((a) => { if (a.text_answer) texts[a.question_id] = a.text_answer; });
  (saved ?? []).forEach((a) => {
    if (a.option_id) answers[a.question_id] = a.option_id;
    if (a.flagged) flags.push(a.question_id);
  });

  return (
    <ExamRunner
      attemptId={attemptId}
      title={(attempt.exams as unknown as { title: string }).title}
      questions={questions}
      initialAnswers={answers}
      initialFlags={flags}
      initialTexts={texts}
      deadlineAt={attempt.deadline_at}
      serverNow={new Date().toISOString()}
    />
  );
}
