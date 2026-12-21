import 'server-only';
import { db } from '@/lib/supabase/admin';
import { num, round1, round2 } from '@/lib/utils';

export type SubjectStat = {
  name: string;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  blank: number;
  total: number;
};

export type TopicStat = {
  subjectName: string;
  topicName: string;
  correct: number;
  wrong: number;
  blank: number;
  total: number;
  percent: number;
};

/**
 * Cəhdi server tərəfində qiymətləndirir. İdempotentdir: nəticə varsa onu qaytarır.
 * Düzgün cavablar yalnız burada (service-role) oxunur.
 */
export async function gradeAttempt(attemptId: string) {
  const sb = db();

  const { data: existing } = await sb.from('exam_results').select('*').eq('attempt_id', attemptId).maybeSingle();
  if (existing) return existing;

  const { data: attempt } = await sb.from('exam_attempts').select('*').eq('id', attemptId).single();
  if (!attempt) throw new Error('Cəhd tapılmadı');

  const now = new Date();
  const deadline = attempt.deadline_at ? new Date(attempt.deadline_at) : null;
  const effectiveEnd = deadline && now > deadline ? deadline : now;
  const duration = Math.max(0, Math.round((effectiveEnd.getTime() - new Date(attempt.started_at).getTime()) / 1000));

  if (attempt.status === 'in_progress') {
    await sb
      .from('exam_attempts')
      .update({ status: 'submitted', submitted_at: effectiveEnd.toISOString() })
      .eq('id', attemptId)
      .eq('status', 'in_progress');
  }

  const { data: questions } = await sb
    .from('questions')
    .select('id, subject_id, topic_id, points, subjects(name), topics(name)')
    .eq('exam_id', attempt.exam_id);

  const qs = (questions ?? []) as unknown as Array<{
    id: string;
    subject_id: string;
    topic_id: string | null;
    points: number | string;
    subjects: { name: string } | null;
    topics: { name: string } | null;
  }>;
  const qIds = qs.map((q) => q.id);

  const correctByQ = new Map<string, string>();
  if (qIds.length) {
    const { data: opts } = await sb.from('answer_options').select('id, question_id').in('question_id', qIds).eq('is_correct', true);
    (opts ?? []).forEach((o) => correctByQ.set(o.question_id, o.id));
  }

  const { data: answers } = await sb.from('student_answers').select('question_id, option_id').eq('attempt_id', attemptId);
  const chosen = new Map<string, string | null>();
  (answers ?? []).forEach((a) => chosen.set(a.question_id, a.option_id));

  const subjects: Record<string, SubjectStat> = {};
  const topics: Record<string, TopicStat> = {};
  let totalScore = 0;
  let maxScore = 0;
  let correct = 0;
  let wrong = 0;
  let blank = 0;

  for (const q of qs) {
    const pts = num(q.points);
    const sel = chosen.get(q.id) ?? null;
    const isBlank = !sel;
    const isCorrect = !!sel && correctByQ.get(q.id) === sel;

    const s = (subjects[q.subject_id] ??= {
      name: q.subjects?.name ?? 'Fənn',
      score: 0, max: 0, correct: 0, wrong: 0, blank: 0, total: 0,
    });
    const tKey = `${q.subject_id}:${q.topic_id ?? 'none'}`;
    const t = (topics[tKey] ??= {
      subjectName: q.subjects?.name ?? 'Fənn',
      topicName: q.topics?.name ?? 'Digər',
      correct: 0, wrong: 0, blank: 0, total: 0, percent: 0,
    });

    s.max += pts; s.total += 1; t.total += 1; maxScore += pts;
    if (isBlank) { s.blank++; t.blank++; blank++; }
    else if (isCorrect) { s.correct++; t.correct++; s.score += pts; totalScore += pts; correct++; }
    else { s.wrong++; t.wrong++; wrong++; }
  }

  Object.values(subjects).forEach((s) => { s.score = round2(s.score); s.max = round2(s.max); });
  Object.values(topics).forEach((t) => { t.percent = t.total ? round1((t.correct / t.total) * 100) : 0; });

  const totalQ = qs.length;
  const row = {
    attempt_id: attemptId,
    profile_id: attempt.profile_id,
    exam_id: attempt.exam_id,
    total_score: round2(totalScore),
    max_score: round2(maxScore),
    correct, wrong, blank,
    accuracy: totalQ ? round1((correct / totalQ) * 100) : 0,
    duration_seconds: duration,
    subject_breakdown: subjects,
    topic_breakdown: topics,
  };

  const { data: inserted, error } = await sb.from('exam_results').insert(row).select('*').single();
  if (error) {
    // Paralel sorğu artıq yazıbsa (unique attempt_id) — onu qaytar.
    const { data: again } = await sb.from('exam_results').select('*').eq('attempt_id', attemptId).maybeSingle();
    if (again) return again;
    throw error;
  }
  return inserted;
}
