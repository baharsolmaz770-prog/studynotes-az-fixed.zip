import 'server-only';
import { db, publicStorageUrl } from '@/lib/supabase/admin';

export async function loadHistory(pid: string) {
  const sb = db();
  const { data: at } = await sb.from('exam_attempts').select('id, exam_id, submitted_at').eq('profile_id', pid).eq('status', 'submitted').order('submitted_at');
  const attempts: any[] = at ?? [];
  if (!attempts.length) return [];
  const [{ data: qs }, { data: ans }] = await Promise.all([
    sb.from('questions').select('id, exam_id, body, image_path, explanation, kind, answer_key, subjects(name), topics(name), answer_options(id, label, body, is_correct)').in('exam_id', attempts.map((a) => a.exam_id)),
    sb.from('student_answers').select('*').in('attempt_id', attempts.map((a) => a.id)),
  ]);
  const byKey = new Map((ans ?? []).map((a: any) => [a.attempt_id + a.question_id, a]));
  return attempts.flatMap((a, n) => (qs ?? []).filter((q: any) => q.exam_id === a.exam_id && !(q.kind === 'written' && byKey.get(a.id + q.id)?.text_answer && byKey.get(a.id + q.id)?.fraction == null)).map((q: any) => {
    const row: any = byKey.get(a.id + q.id);
    const options: any[] = [...q.answer_options].sort((x, y) => x.label.localeCompare(y.label));
    const mine = q.kind === 'closed' ? options.find((o) => o.id === row?.option_id) : row?.text_answer ? { label: '•', body: row.text_answer, is_correct: Number(row.fraction) === 1 } : undefined;
    if (q.kind === 'coded') options.push({ id: 'key', label: '•', body: q.answer_key, is_correct: true });
    return {
      kind: q.kind as string, id: q.id as string, attempt: a.id as string, n: n + 1, date: a.submitted_at as string,
      body: q.body as string, image: publicStorageUrl('question-images', q.image_path), explanation: q.explanation as string | null,
      subject: (q.subjects?.name ?? '') as string, topic: (q.topics?.name ?? 'Digər') as string,
      options, mine, ok: !!mine?.is_correct, blank: !mine, time: (row?.time_spent ?? 0) as number,
    };
  }));
}
