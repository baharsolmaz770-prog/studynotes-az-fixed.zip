import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { authStudent } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const GRACE_MS = 60_000;

/** Cavabı avtomatik yadda saxlayır. Bədəndə yalnız verilən sahələr yenilənir. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await authStudent();
  if (!me) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const questionId = String(body?.questionId ?? '');
  if (!questionId) return NextResponse.json({ error: 'Yanlış sorğu.' }, { status: 400 });

  const sb = db();
  const { data: attempt } = await sb.from('exam_attempts').select('*').eq('id', id).eq('profile_id', me.id).maybeSingle();
  if (!attempt) return NextResponse.json({ error: 'Tapılmadı.' }, { status: 404 });
  if (attempt.status !== 'in_progress') return NextResponse.json({ error: 'Sınaq bitib.' }, { status: 409 });
  if (attempt.deadline_at && Date.now() > new Date(attempt.deadline_at).getTime() + GRACE_MS)
    return NextResponse.json({ error: 'Vaxt bitib.' }, { status: 409 });

  const { data: q } = await sb.from('questions').select('id').eq('id', questionId).eq('exam_id', attempt.exam_id).maybeSingle();
  if (!q) return NextResponse.json({ error: 'Sual bu sınağa aid deyil.' }, { status: 400 });

  if (typeof body.addSeconds === 'number') {
    const add = Math.min(Math.max(Math.round(body.addSeconds), 0), 3 * 3600);
    const key = { attempt_id: id, question_id: questionId };
    await sb.from('student_answers').upsert(key, { onConflict: 'attempt_id,question_id', ignoreDuplicates: true });
    const { data: old } = await sb.from('student_answers').select('time_spent').match(key).maybeSingle();
    if (old) await sb.from('student_answers').update({ time_spent: old.time_spent + add }).match(key);
    return NextResponse.json({ ok: true });
  }

  const row: Record<string, unknown> = {
    attempt_id: id, question_id: questionId, updated_at: new Date().toISOString(),
  };
  if ('optionId' in body) {
    if (body.optionId === null) row.option_id = null;
    else {
      const { data: opt } = await sb
        .from('answer_options').select('id').eq('id', String(body.optionId)).eq('question_id', questionId).maybeSingle();
      if (!opt) return NextResponse.json({ error: 'Variant yanlışdır.' }, { status: 400 });
      row.option_id = opt.id;
    }
  }
  if (typeof body.textAnswer === 'string') row.text_answer = body.textAnswer.slice(0, 5000);
  if (typeof body.flagged === 'boolean') row.flagged = body.flagged;

  const { error } = await sb.from('student_answers').upsert(row, { onConflict: 'attempt_id,question_id' });
  if (error) return NextResponse.json({ error: 'Yadda saxlanmadı.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
