import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/supabase/admin';
import { loadHistory } from '@/lib/learning';
import { retry } from '../actions';

export default async function Page({ searchParams }: { searchParams: Promise<{ fenn?: string; movzu?: string; cavab?: string }> }) {
  const me = await requireStudent();
  const p = await searchParams;
  const wrong = new Map((await loadHistory(me.id)).filter((x) => !x.ok).map((x) => [x.id, x]));
  const { data } = await db().from('mistake_reviews').select('*').eq('profile_id', me.id);
  const rev = new Map((data ?? []).map((r: any) => [r.question_id, r]));
  const all = [...wrong.values()];
  const list = all.filter((x) => (!p.fenn || x.subject === p.fenn) && (!p.movzu || x.topic === p.movzu));
  const due = (id: string) => { const r: any = rev.get(id); return !r || (r.correct_count < 2 && new Date(r.due_at).getTime() <= Date.now()); };
  list.sort((a, b) => Number(due(b.id)) - Number(due(a.id)));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">📕 Səhv dəftəri</h1>
      {p.cavab && <p className="card">{p.cavab === 'duz' ? '✅ Düzdür!' : '❌ Səhvdir, izaha bax və yenidən cəhd et.'}</p>}
      <form className="flex flex-wrap gap-2">
        {(['fenn', 'movzu'] as const).map((k) => (
          <select key={k} name={k} defaultValue={p[k] ?? ''} className="input !w-auto">
            <option value="">{k === 'fenn' ? 'Bütün fənlər' : 'Bütün mövzular'}</option>
            {[...new Set(all.map((x) => (k === 'fenn' ? x.subject : x.topic)))].map((v) => <option key={v}>{v}</option>)}
          </select>
        ))}
        <button className="btn-primary">Süz</button>
      </form>
      {!list.length && <p className="card">Burada hələ sual yoxdur. Sınaq verdikdən sonra səhvlərin bura yazılacaq.</p>}
      {list.map((x) => {
        const learned = (rev.get(x.id) as any)?.correct_count >= 2;
        return (
          <article key={x.id} className="card border-l-4 border-l-violet-500">
            <div className="flex flex-wrap gap-2">
              <span className="badge bg-violet-100 text-violet-800">{x.subject}: {x.topic}</span>
              <span className="badge bg-slate-100">{new Date(x.date).toLocaleDateString('az-AZ')}</span>
              {x.blank && <span className="badge bg-amber-100 text-amber-800">Boş buraxılıb</span>}
              {learned && <span className="badge bg-green-100 text-green-800">Öyrənildi</span>}
              {!learned && due(x.id) && <span className="badge bg-rose-100 text-rose-800">Bu gün təkrar et</span>}
            </div>
            <p className="mt-3 whitespace-pre-wrap">{x.body}</p>
            {x.image && <img src={x.image} alt="Sualın şəkli" className="mt-3 max-h-72" />}
            <details className="mt-3">
              <summary className="btn-light cursor-pointer">Yenidən həll et</summary>
              <form action={retry} className="mt-2 grid gap-2">
                <input type="hidden" name="q" value={x.id} />
                {x.kind === 'coded' && <><input name="t" required className="input" placeholder="Cavabın" /><button className="btn-primary">Yoxla</button></>}
                {x.kind === 'closed' && x.options.map((o) => <button key={o.id} name="o" value={o.id} className="btn-outline !justify-start text-left">{o.label}) {o.body}</button>)}
              </form>
            </details>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold">Cavab və izah</summary>
              <p>Sənin cavabın: {x.mine ? `${x.mine.label}) ${x.mine.body}` : 'boş'}</p>
              <p>Düzgün cavab: {x.options.filter((o) => o.is_correct).map((o) => `${o.label}) ${o.body}`)}</p>
              <p className="mt-1 whitespace-pre-wrap">{x.explanation ?? 'İzah hələ əlavə edilməyib.'}</p>
            </details>
          </article>
        );
      })}
    </div>
  );
}
