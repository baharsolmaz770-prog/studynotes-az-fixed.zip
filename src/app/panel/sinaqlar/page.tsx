import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/supabase/admin';
import StartExamButton from '@/components/StartExamButton';
import { CATEGORY_LABEL } from '@/lib/utils';

export default async function Page() {
  const me = await requireStudent();
  const sb = db();
  const [{ data: examsRaw }, { data: attempts }] = await Promise.all([
    sb.from('exams').select('id, title, description, category, duration_minutes, max_attempts, pdf_path, pdf_visible, subjects(name)').eq('is_published', true).order('created_at', { ascending: false }),
    sb.from('exam_attempts').select('exam_id, status').eq('profile_id', me.id),
  ]);
  const exams = (examsRaw ?? []) as unknown as Array<{
    id: string; title: string; description: string | null; category: string; duration_minutes: number | null;
    max_attempts: number | null; pdf_path: string | null; pdf_visible: boolean; subjects: { name: string } | null;
  }>;

  const info = (id: string) => {
    const mine = (attempts ?? []).filter((a) => a.exam_id === id);
    return { used: mine.length, active: mine.some((a) => a.status === 'in_progress') };
  };

  return (
    <div>
      <h1 className="text-2xl">Sınaqlar</h1>
      {(['buraxilis', 'ferdi'] as const).map((cat) => {
        const list = exams.filter((e) => e.category === cat);
        return (
          <div key={cat} className="mt-8">
            <h2 className="mb-3 text-lg">{CATEGORY_LABEL[cat]}ları</h2>
            {list.length === 0 ? <p className="text-sm text-slate-500">Hələ sınaq yoxdur.</p> : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((e) => {
                  const { used, active } = info(e.id);
                  const limitReached = !active && !!e.max_attempts && used >= e.max_attempts;
                  return (
                    <div key={e.id} className="card flex flex-col">
                      <h3 className="text-base">{e.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {e.subjects?.name ?? 'Azərbaycan dili · Riyaziyyat · İngilis dili'}
                        {e.duration_minutes ? ` · ${e.duration_minutes} dəq` : ' · vaxt məhdudiyyəti yoxdur'}
                      </p>
                      {e.description && <p className="mt-2 text-sm text-slate-600">{e.description}</p>}
                      <p className="mt-2 text-xs text-slate-500">
                        Cəhd: {used}{e.max_attempts ? ` / ${e.max_attempts}` : ' (limitsiz)'}
                      </p>
                      <div className="mt-auto space-y-2 pt-4">
                        {limitReached ? (
                          <p className="rounded-lg bg-slate-100 p-2 text-center text-xs text-slate-600">Cəhd limiti bitib</p>
                        ) : (
                          <StartExamButton examId={e.id} label={active ? 'Davam et' : used > 0 ? 'Yenidən həll et' : 'Başla'} />
                        )}
                        {e.pdf_path && e.pdf_visible && (
                          <a href={`/api/exams/${e.id}/pdf`} target="_blank" className="btn-outline w-full">PDF-ə bax</a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
