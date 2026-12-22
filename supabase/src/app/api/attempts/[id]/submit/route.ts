import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { authStudent } from '@/lib/auth';
import { gradeAttempt } from '@/lib/grading';

export const dynamic = 'force-dynamic';
const GRACE_MS = 60_000;

/**
 * İmtahanı təhvil verir. Bədəndə son cavab snapshot-ı ola bilər (offline qalmış cavablar üçün);
 * yalnız vaxt (+1 dəq güzəşt) keçməyibsə qəbul olunur. Bal serverdə hesablanır.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await authStudent();
  if (!me) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const sb = db();

  const { data: attempt } = await sb.from('exam_attempts').select('*').eq('id', id).eq('profile_id', me.id).maybeSingle();
  if (!attempt) return NextResponse.json({ error: 'Tapılmadı.' }, { status: 404 });

  if (attempt.status === 'in_progress') {
    const inTime = !attempt.deadline_at || Date.now() <= new Date(attempt.deadline_at).getTime() + GRACE_MS;
    const answers = body?.answers as Record<string, string | null> | undefined;
    const flagged = (body?.flagged as string[] | undefined) ?? [];

    if (inTime && answers && typeof answers === 'object') {
      const { data: qs } = await sb.from('questions').select('id').eq('exam_id', attempt.exam_id);
      const validQ = new Set((qs ?? []).map((q) => q.id));
      const qIds = Object.keys(answers).filter((q) => validQ.has(q));
      const optIds = qIds.map((q) => answers[q]).filter((o): o is string => !!o);
      const validOpt = new Map<string, string>();
      if (optIds.length) {
        const { data: opts } = await sb.from('answer_options').select('id, question_id').in('id', optIds);
        (opts ?? []).forEach((o) => validOpt.set(o.id, o.question_id));
      }
      const rows = qIds.map((q) => {
        const o = answers[q];
        return {
          attempt_id: id, question_id: q,
          option_id: o && validOpt.get(o) === q ? o : null,
          flagged: flagged.includes(q),
          updated_at: new Date().toISOString(),
        };
      });
      if (rows.length) await sb.from('student_answers').upsert(rows, { onConflict: 'attempt_id,question_id' });
    }
  }

  if (attempt.status === 'in_progress' && body?.texts && (!attempt.deadline_at || Date.now() <= new Date(attempt.deadline_at).getTime() + GRACE_MS)) {
    const { data: qs } = await sb.from('questions').select('id').eq('exam_id', attempt.exam_id).neq('kind', 'closed');
    for (const q of qs ?? []) {
      const t = body.texts[q.id];
      if (typeof t === 'string') await sb.from('student_answers').upsert({ attempt_id: id, question_id: q.id, text_answer: t.slice(0, 5000) }, { onConflict: 'attempt_id,question_id' });
    }
  }

  try {
    await gradeAttempt(id);
  } catch {
    return NextResponse.json({ error: 'Nəticə hesablanarkən xəta baş verdi. Yenidən cəhd edin.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, redirectUrl: `/panel/netice/${id}` });
}
