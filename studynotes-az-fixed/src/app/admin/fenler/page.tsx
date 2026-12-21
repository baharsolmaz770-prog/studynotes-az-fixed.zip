import { db } from '@/lib/supabase/admin';
import { addTopic, deleteTopic } from '../actions';
import Flash from '@/components/Flash';

export default async function Page({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  const { data } = await db().from('subjects').select('id, name, topics(id, name)').order('sort');
  const subjects = (data ?? []) as unknown as { id: string; name: string; topics: { id: string; name: string }[] }[];
  return (
    <div>
      <h1 className="text-2xl">Fənn və mövzular</h1>
      <p className="mt-1 text-sm text-slate-600">Suallar bu mövzulara bağlanır; şagirdin mövzu analizi buna əsaslanır.</p>
      <div className="mt-4"><Flash err={err} /></div>
      <div className="grid gap-6 md:grid-cols-3">
        {subjects.map((s) => (
          <div key={s.id} className="card">
            <h2 className="text-lg">{s.name}</h2>
            <ul className="mt-3 space-y-1.5">
              {[...s.topics].sort((a, b) => a.name.localeCompare(b.name, 'az')).map((t) => (
                <li key={t.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                  {t.name}
                  <form action={deleteTopic}><input type="hidden" name="id" value={t.id} /><button className="text-xs text-red-600 hover:underline">Sil</button></form>
                </li>
              ))}
            </ul>
            <form action={addTopic} className="mt-4 flex gap-2">
              <input type="hidden" name="subject_id" value={s.id} />
              <input name="name" required placeholder="Yeni mövzu" className="input" />
              <button className="btn-primary">+</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
