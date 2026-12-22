'use server';
import { randomUUID } from 'crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/supabase/admin';
import { authAdmin } from '@/lib/auth';

async function guard() {
  const a = await authAdmin();
  if (!a) redirect('/daxil-ol');
  return a;
}
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const intOrNull = (f: FormData, k: string) => {
  const v = str(f, k);
  if (!v) return null;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const back = (url: string, err?: string, ok?: string): never => {
  const sep = url.includes('?') ? '&' : '?';
  redirect(err ? `${url}${sep}err=${encodeURIComponent(err)}` : ok ? `${url}${sep}ok=${encodeURIComponent(ok)}` : url);
};

function ext(name: string) {
  const m = name.toLowerCase().match(/\.([a-z0-9]{1,5})$/);
  return m ? m[1] : 'bin';
}

// ───────── Şagirdlər ─────────
export async function toggleStudent(formData: FormData) {
  await guard();
  const id = str(formData, 'id');
  const active = str(formData, 'active') === 'true';
  await db().from('profiles').update({ is_active: active }).eq('id', id).eq('role', 'student');
  revalidatePath('/admin/shagirdler');
  revalidatePath(`/admin/shagirdler/${id}`);
}

// ───────── Fənn / mövzu ─────────
export async function addTopic(formData: FormData) {
  await guard();
  const subject_id = str(formData, 'subject_id');
  const name = str(formData, 'name');
  if (!subject_id || !name) return back('/admin/fenler', 'Mövzu adı boş ola bilməz.');
  const { error } = await db().from('topics').insert({ subject_id, name });
  if (error) return back('/admin/fenler', 'Bu mövzu artıq mövcuddur.');
  revalidatePath('/admin/fenler');
}

export async function deleteTopic(formData: FormData) {
  await guard();
  await db().from('topics').delete().eq('id', str(formData, 'id')); // sualların topic_id-si null olur
  revalidatePath('/admin/fenler');
}

// ───────── Sınaqlar ─────────
export async function createExam(formData: FormData) {
  await guard();
  const title = str(formData, 'title');
  const category = str(formData, 'category');
  const subject_id = str(formData, 'subject_id') || null;
  if (!title) return back('/admin/sinaqlar', 'Sınağın adını yazın.');
  if (!['buraxilis', 'ferdi'].includes(category)) return back('/admin/sinaqlar', 'Kateqoriyanı seçin.');
  if (category === 'ferdi' && !subject_id) return back('/admin/sinaqlar', 'Fərdi sınaq üçün fənn seçin.');

  const { data, error } = await db()
    .from('exams')
    .insert({
      title, category, subject_id: category === 'ferdi' ? subject_id : null,
      description: str(formData, 'description') || null,
      duration_minutes: intOrNull(formData, 'duration_minutes'),
      max_attempts: intOrNull(formData, 'max_attempts'),
    })
    .select('id').single();
  if (error || !data) return back('/admin/sinaqlar', 'Sınaq yaradıla bilmədi.');
  redirect(`/admin/sinaqlar/${data.id}`);
}

export async function updateExam(formData: FormData) {
  await guard();
  const id = str(formData, 'id');
  const url = `/admin/sinaqlar/${id}`;
  const title = str(formData, 'title');
  if (!title) return back(url, 'Sınağın adını yazın.');

  const patch: Record<string, unknown> = {
    title,
    description: str(formData, 'description') || null,
    duration_minutes: intOrNull(formData, 'duration_minutes'),
    max_attempts: intOrNull(formData, 'max_attempts'),
    pdf_visible: formData.get('pdf_visible') === 'on',
  };

  const pdf = formData.get('pdf');
  if (pdf instanceof File && pdf.size > 0) {
    if (pdf.type !== 'application/pdf') return back(url, 'Yalnız PDF faylı yükləyin.');
    const path = `${id}/${randomUUID()}.pdf`;
    const up = await db().storage.from('exam-pdfs').upload(path, Buffer.from(await pdf.arrayBuffer()), { contentType: 'application/pdf' });
    if (up.error) return back(url, 'PDF yüklənmədi.');
    const { data: old } = await db().from('exams').select('pdf_path').eq('id', id).maybeSingle();
    if (old?.pdf_path) await db().storage.from('exam-pdfs').remove([old.pdf_path]);
    patch.pdf_path = path;
  }
  if (formData.get('remove_pdf') === 'on') {
    const { data: old } = await db().from('exams').select('pdf_path').eq('id', id).maybeSingle();
    if (old?.pdf_path) await db().storage.from('exam-pdfs').remove([old.pdf_path]);
    patch.pdf_path = null; patch.pdf_visible = false;
  }

  const { error } = await db().from('exams').update(patch).eq('id', id);
  if (error) return back(url, 'Yadda saxlanmadı.');
  revalidatePath(url);
  return back(url, undefined, 'Yadda saxlanıldı.');
}

export async function setPublished(formData: FormData) {
  await guard();
  const id = str(formData, 'id');
  const publish = str(formData, 'publish') === 'true';
  const url = `/admin/sinaqlar/${id}`;
  if (publish) {
    // Yayımlamazdan əvvəl: sualların və variantların yoxlanması
    const { data: qs } = await db().from('questions').select('id, answer_options(is_correct)').eq('exam_id', id);
    const list = (qs ?? []) as unknown as { id: string; answer_options: { is_correct: boolean }[] }[];
    if (!list.length) return back(url, 'Sual əlavə etmədən yayımlamaq olmaz.');
    const bad = list.filter((q) => q.answer_options.length < 2 || !q.answer_options.some((o) => o.is_correct)).length;
    if (bad) return back(url, `${bad} sualda düzgün cavab və ya kifayət qədər variant yoxdur.`);
  }
  await db().from('exams').update({ is_published: publish }).eq('id', id);
  revalidatePath(url);
  revalidatePath('/admin/sinaqlar');
  return back(url, undefined, publish ? 'Sınaq yayımlandı.' : 'Sınaq gizlədildi.');
}

export async function deleteExam(formData: FormData) {
  await guard();
  const id = str(formData, 'id');
  const { count } = await db().from('exam_attempts').select('id', { count: 'exact', head: true }).eq('exam_id', id);
  if (count) return back(`/admin/sinaqlar/${id}`, 'Bu sınaq üzrə şagird nəticələri var — silmək olmaz. Əvəzinə sınağı gizlədin.');
  const { data: ex } = await db().from('exams').select('pdf_path').eq('id', id).maybeSingle();
  if (ex?.pdf_path) await db().storage.from('exam-pdfs').remove([ex.pdf_path]);
  await db().from('exams').delete().eq('id', id);
  redirect('/admin/sinaqlar');
}

// ───────── Suallar ─────────
export async function saveQuestion(formData: FormData) {
  await guard();
  const sb = db();
  const examId = str(formData, 'exam_id');
  const qid = str(formData, 'question_id');
  const url = `/admin/sinaqlar/${examId}`;
  const formUrl = qid ? `${url}/sual/${qid}` : url;

  const body = str(formData, 'body');
  const subject_id = str(formData, 'subject_id');
  const topic_id = str(formData, 'topic_id') || null;
  const points = Number(str(formData, 'points').replace(',', '.'));
  const correctLabel = str(formData, 'correct');
  if (!body) return back(formUrl, 'Sualın mətni boş ola bilməz.');
  if (!subject_id) return back(formUrl, 'Fənni seçin.');
  if (!Number.isFinite(points) || points <= 0) return back(formUrl, 'Bal müsbət ədəd olmalıdır.');

  const kind = str(formData, 'kind') || 'closed';
  if (kind === 'coded' && !str(formData, 'answer_key')) return back(formUrl, 'Düzgün cavabı daxil edin.');
  const options = kind !== 'closed' ? [] : ['A', 'B', 'C', 'D', 'E']
    .map((label) => ({ label, body: str(formData, `opt_${label}`) }))
    .filter((o) => o.body);
  if (kind === 'closed' && options.length < 2) return back(formUrl, 'Ən azı 2 cavab variantı daxil edin.');
  if (kind === 'closed' && !options.some((o) => o.label === correctLabel)) return back(formUrl, 'Düzgün cavab daxil edilmiş variantlardan biri olmalıdır.');

  // Mövzu seçilmiş fənnə aid olmalıdır
  if (topic_id) {
    const { data: t } = await sb.from('topics').select('subject_id').eq('id', topic_id).maybeSingle();
    if (!t || t.subject_id !== subject_id) return back(formUrl, 'Mövzu seçilmiş fənnə aid deyil.');
  }

  let image_path: string | undefined;
  const img = formData.get('image');
  if (img instanceof File && img.size > 0) {
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(img.type)) return back(formUrl, 'Şəkil formatı PNG, JPG, WEBP və ya GIF olmalıdır.');
    if (img.size > 5 * 1024 * 1024) return back(formUrl, 'Şəkil 5 MB-dan böyük ola bilməz.');
    const path = `${examId}/${randomUUID()}.${ext(img.name)}`;
    const up = await sb.storage.from('question-images').upload(path, Buffer.from(await img.arrayBuffer()), { contentType: img.type });
    if (up.error) return back(formUrl, 'Şəkil yüklənmədi.');
    image_path = path;
  }

  const base: Record<string, unknown> = {
    kind, answer_key: str(formData, 'answer_key') || null, body, subject_id, topic_id, points, explanation: str(formData, 'explanation') || null,
  };
  if (image_path) base.image_path = image_path;
  if (formData.get('remove_image') === 'on') base.image_path = null;

  let questionId = qid;
  if (qid) {
    const pos = intOrNull(formData, 'position');
    if (pos) base.position = pos;
    const { error } = await sb.from('questions').update(base).eq('id', qid).eq('exam_id', examId);
    if (error) return back(formUrl, 'Sual yadda saxlanmadı.');
  } else {
    const { data: last } = await sb.from('questions').select('position').eq('exam_id', examId).order('position', { ascending: false }).limit(1);
    base.exam_id = examId;
    base.position = (last?.[0]?.position ?? 0) + 1;
    const { data, error } = await sb.from('questions').insert(base).select('id').single();
    if (error || !data) return back(formUrl, 'Sual yadda saxlanmadı.');
    questionId = data.id;
  }

  // Variantları yenilə: id-ləri saxlamaq üçün (şagird cavabları bağlıdır) upsert + artıqları sil
  await sb.from('answer_options').update({ is_correct: false }).eq('question_id', questionId);
  const rows = options.map((o) => ({ question_id: questionId, label: o.label, body: o.body, is_correct: o.label === correctLabel }));
  if (kind !== 'closed') {
    await sb.from('answer_options').delete().eq('question_id', questionId);
    revalidatePath(url);
    return back(url, undefined, 'Sual yadda saxlandı.');
  }
  const { error: oErr } = await sb.from('answer_options').upsert(rows, { onConflict: 'question_id,label' });
  if (oErr) return back(formUrl, 'Variantlar yadda saxlanmadı.');
  const keep = options.map((o) => o.label);
  await sb.from('answer_options').delete().eq('question_id', questionId).not('label', 'in', `(${keep.join(',')})`);

  revalidatePath(url);
  return back(url, undefined, qid ? 'Sual yeniləndi.' : 'Sual əlavə olundu.');
}

export async function deleteQuestion(formData: FormData) {
  await guard();
  const examId = str(formData, 'exam_id');
  const { error } = await db().from('questions').delete().eq('id', str(formData, 'id')).eq('exam_id', examId);
  if (error) return back(`/admin/sinaqlar/${examId}`, 'Bu suala şagird cavabları bağlıdır — silmək olmaz.');
  revalidatePath(`/admin/sinaqlar/${examId}`);
  return back(`/admin/sinaqlar/${examId}`, undefined, 'Sual silindi.');
}

// ───────── Qiymət ─────────
export async function savePrice(formData: FormData) {
  await guard();
  const price = Number(str(formData, 'price').replace(',', '.'));
  if (!Number.isFinite(price) || price < 0 || price > 10000) return back('/admin/odenisler', 'Qiymət düzgün deyil.');
  await db().from('settings').upsert({ key: 'access_price_azn', value: price.toFixed(2), updated_at: new Date().toISOString() });
  revalidatePath('/admin/odenisler');
  return back('/admin/odenisler', undefined, 'Qiymət yeniləndi. Yeni qiymət yalnız yeni ödənişlərə tətbiq olunur.');
}
