import 'server-only';
import { db } from '@/lib/supabase/admin';
import type { ResultRow } from '@/lib/stats';

/** Şagirdin bütün nəticələri, köhnədən yeniyə. */
export async function loadResults(profileId: string): Promise<ResultRow[]> {
  const { data } = await db()
    .from('exam_results')
    .select('*, exams(title, category)')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: true });
  return (data ?? []) as unknown as ResultRow[];
}
