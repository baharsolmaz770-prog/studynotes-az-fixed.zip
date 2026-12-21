import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { authStudent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await authStudent();
  if (!me) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 401 });
  const { id: examId } = await params;
  const sb = db();

  const { data: exam } = await sb.from('exams').select('*').eq('id', examId).eq('is_published', true).maybeSingle();
  if (!exam) return NextResponse.json({ error: 'Sınaq tapılmadı.' }, { status: 404 });

  // Davam edən cəhd varsa ona qaytar
  const { data: active } = await sb
    .from('exam_attempts').select('id')
    .eq('profile_id', me.id).eq('exam_id', examId).eq('status', 'in_progress').maybeSingle();
  if (active) return NextResponse.json({ attemptId: active.id });

  const { count } = await sb
    .from('exam_attempts').select('id', { count: 'exact', head: true })
    .eq('profile_id', me.id).eq('exam_id', examId);
  const used = count ?? 0;
  if (exam.max_attempts && used >= exam.max_attempts)
    return NextResponse.json({ error: 'Bu sınaq üçün cəhd limiti bitib.' }, { status: 403 });

  const { count: qCount } = await sb.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId);
  if (!qCount) return NextResponse.json({ error: 'Bu sınaqda hələ sual yoxdur.' }, { status: 409 });

  const now = new Date();
  const deadline = exam.duration_minutes ? new Date(now.getTime() + exam.duration_minutes * 60_000) : null;

  const { data: attempt, error } = await sb
    .from('exam_attempts')
    .insert({
      profile_id: me.id, exam_id: examId, attempt_no: used + 1,
      started_at: now.toISOString(), deadline_at: deadline?.toISOString() ?? null,
    })
    .select('id').single();

  if (error) {
    // Paralel başlatma: unikal indeks pozulubsa mövcud cəhdi tap
    const { data: again } = await sb
      .from('exam_attempts').select('id')
      .eq('profile_id', me.id).eq('exam_id', examId).eq('status', 'in_progress').maybeSingle();
    if (again) return NextResponse.json({ attemptId: again.id });
    return NextResponse.json({ error: 'Sınaq başladıla bilmədi.' }, { status: 500 });
  }
  return NextResponse.json({ attemptId: attempt.id });
}
