'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/supabase/admin';
import { norm } from '@/lib/dim';
import { loadHistory } from '@/lib/learning';

export async function retry(f: FormData) {
  const me = await requireStudent();
  const id = String(f.get('q'));
  const q = (await loadHistory(me.id)).find((x) => x.id === id && !x.ok);
  if (!q) return;
  if (q.kind === 'written') return;
  const ok = q.kind === 'coded' ? norm(String(f.get('t'))) === norm(q.options[0]?.body) : !!q.options.find((o) => o.id === f.get('o'))?.is_correct;
  const { data } = await db().from('mistake_reviews').select('*').eq('profile_id', me.id).eq('question_id', id).maybeSingle();
  // vaxtı çatmamış düzgün cavab sayılmır
  const early = data && new Date(data.due_at).getTime() > Date.now();
  if (!(ok && early)) {
    const count = ok ? (data?.correct_count ?? 0) + 1 : 0;
    const days = ok && count === 1 ? 7 : 3;
    await db().from('mistake_reviews').upsert({ profile_id: me.id, question_id: id, correct_count: count, due_at: new Date(Date.now() + days * 864e5).toISOString() });
  }
  revalidatePath('/panel/sehvler');
  redirect(`/panel/sehvler?cavab=${ok ? 'duz' : 'sehv'}`);
}

export async function saveGoal(f: FormData) {
  const me = await requireStudent();
  await db().from('goals').upsert({ profile_id: me.id, target: Number(f.get('target')), exam_date: String(f.get('date')) });
  revalidatePath('/panel/yol');
}
