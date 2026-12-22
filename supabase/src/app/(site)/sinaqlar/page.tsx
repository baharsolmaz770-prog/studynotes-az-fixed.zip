import Link from 'next/link';
import { db } from '@/lib/supabase/admin';
import { CATEGORY_LABEL } from '@/lib/utils';

export const metadata = { title: 'Sınaqlar — studynotes.az' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const { data } = await db()
    .from('exams')
    .select('id, title, description, category, duration_minutes, subjects(name)')
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  const exams = (data ?? []) as unknown as Array<{
    id: string; title: string; description: string | null; category: string;
    duration_minutes: number | null; subjects: { name: string } | null;
  }>;

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-3xl">Sınaqlar</h1>
      <p className="mt-2 text-slate-600">Sınaqları həll etmək üçün giriş paketi lazımdır.</p>
      {(['buraxilis', 'ferdi'] as const).map((cat) => {
        const list = exams.filter((e) => e.category === cat);
        return (
          <div key={cat} className="mt-10">
            <h2 className="mb-4 text-xl">{CATEGORY_LABEL[cat]}ları</h2>
            {list.length === 0 ? (
              <p className="text-sm text-slate-500">Hələ sınaq əlavə olunmayıb.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((e) => (
                  <div key={e.id} className="card">
                    <h3 className="text-base">{e.title}</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {e.subjects?.name ?? 'Azərbaycan dili · Riyaziyyat · İngilis dili'}
                      {e.duration_minutes ? ` · ${e.duration_minutes} dəq` : ''}
                    </p>
                    {e.description && <p className="mt-2 text-sm text-slate-600">{e.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <div className="mt-10"><Link href="/odenis" className="btn-primary">Giriş paketini al</Link></div>
    </section>
  );
}
