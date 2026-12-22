import { saveQuestion } from '@/app/admin/actions';

export type SubjectOpt = { id: string; name: string; topics: { id: string; name: string }[] };
export type QuestionDefaults = {
  id?: string; body?: string; subject_id?: string; topic_id?: string | null; points?: number; explanation?: string | null;
  kind?: string; answer_key?: string | null; position?: number; image_url?: string | null; options?: { label: string; body: string; is_correct: boolean }[];
};

export default function QuestionForm({ examId, subjects, lockedSubjectId, q }: {
  examId: string; subjects: SubjectOpt[]; lockedSubjectId?: string | null; q?: QuestionDefaults;
}) {
  const opt = (l: string) => q?.options?.find((o) => o.label === l);
  const correct = q?.options?.find((o) => o.is_correct)?.label ?? 'A';
  const visible = lockedSubjectId ? subjects.filter((s) => s.id === lockedSubjectId) : subjects;

  return (
    <form action={saveQuestion} encType="multipart/form-data" className="space-y-4">
      <input type="hidden" name="exam_id" value={examId} />
      {q?.id && <input type="hidden" name="question_id" value={q.id} />}

      <div>
        <label className="label">Sualın mətni</label>
        <textarea name="body" required rows={4} defaultValue={q?.body} className="input" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Fənn</label>
          <select name="subject_id" required defaultValue={q?.subject_id ?? lockedSubjectId ?? ''} className="input">
            {!lockedSubjectId && <option value="" disabled>Seç</option>}
            {visible.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Mövzu</label>
          <select name="topic_id" defaultValue={q?.topic_id ?? ''} className="input">
            <option value="">— Mövzusuz —</option>
            {visible.map((s) => (
              <optgroup key={s.id} label={s.name}>
                {s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Bal</label>
          <input name="points" required defaultValue={q?.points ?? 1} inputMode="decimal" className="input" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Tapşırığın tipi
          <select name="kind" defaultValue={q?.kind ?? 'closed'} className="input">
            <option value="closed">Qapalı</option><option value="coded">Kodlaşdırılan</option><option value="written">Yazılı</option>
          </select>
        </label>
        <label className="label">Düzgün cavab (kodlaşdırılan üçün)<input name="answer_key" defaultValue={q?.answer_key ?? ''} className="input" /></label>
      </div>

      <div>
        <label className="label">Cavab variantları (boş qalanlar əlavə olunmur; ən azı 2)</label>
        <div className="space-y-2">
          {['A', 'B', 'C', 'D', 'E'].map((l) => (
            <div key={l} className="flex items-center gap-2">
              <label className="flex shrink-0 items-center gap-1.5 text-sm font-semibold">
                <input type="radio" name="correct" value={l} defaultChecked={correct === l} /> {l}
              </label>
              <input name={`opt_${l}`} defaultValue={opt(l)?.body} placeholder={`Variant ${l}`} className="input" />
            </div>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-500">Düzgün cavabı radio düyməsi ilə seç.</p>
      </div>

      <div>
        <label className="label">İzah (şagird nəticədə görəcək)</label>
        <textarea name="explanation" rows={3} defaultValue={q?.explanation ?? ''} className="input" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Şəkil (PNG/JPG/WEBP, ≤5 MB)</label>
          <input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif" className="input" />
          {q?.image_url && (
            <div className="mt-2 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={q.image_url} alt="" className="max-h-24 rounded border" />
              <label className="mt-1 flex items-center gap-1.5"><input type="checkbox" name="remove_image" /> Şəkli sil</label>
            </div>
          )}
        </div>
        {q?.id && (
          <div>
            <label className="label">Sıra nömrəsi</label>
            <input name="position" type="number" min={1} defaultValue={q.position} className="input" />
          </div>
        )}
      </div>

      <button className="btn-primary">{q?.id ? 'Sualı yenilə' : 'Sual əlavə et'}</button>
    </form>
  );
}
