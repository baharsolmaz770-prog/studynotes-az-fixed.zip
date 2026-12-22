import { requireStudent } from '@/lib/auth';
import { loadHistory } from '@/lib/learning';

export default async function Page() {
  const me = await requireStudent();
  const h = (await loadHistory(me.id)).filter((x) => x.time > 0);
  const avg = h.reduce((s, x) => s + x.time, 0) / (h.length || 1);
  const sum = (key: (x: (typeof h)[number]) => string) => h.reduce((m, x) => m.set(key(x), (m.get(key(x)) ?? 0) + x.time), new Map<string, number>());
  const bars = (title: string, m: Map<string, number>) => (
    <section className="card">
      <h2 className="mb-2">{title}</h2>
      {[...m].map(([k, v]) => (
        <div key={k} className="mb-2 text-sm">
          {k}: {Math.floor(v / 60)} dəq {v % 60} san
          <div className="h-3 rounded-full bg-gradient-to-r from-violet-500 to-sky-400" style={{ width: `${(v / Math.max(...m.values())) * 100}%` }} />
        </div>
      ))}
    </section>
  );
  const top = (title: string, tip: string, items: typeof h) => (
    <section className="card">
      <h2>{title}</h2>
      <p className="mb-2 text-sm text-slate-500">{tip}</p>
      {!items.length && <p className="text-sm">Belə sual yoxdur.</p>}
      {items.slice(0, 5).map((x) => <p key={x.attempt + x.id} className="truncate text-sm"><b>{x.time} san</b> {x.subject}: {x.body}</p>)}
    </section>
  );
  const slow = [...h].sort((a, b) => b.time - a.time);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">⏱️ Vaxt rentgeni</h1>
      {!h.length ? <p className="card">Vaxt məlumatı növbəti sınağından sonra görünəcək.</p> : <>
        {bars('Fənlər üzrə vaxt', sum((x) => x.subject))}
        {bars('Sınaqlar üzrə vaxtın dəyişməsi', sum((x) => `Sınaq ${x.n}`))}
        {top('Ən çox vaxt aparan', 'Çətin sualı işarələ, sonda qayıt.', slow)}
        {top('Sürətli, amma səhv', 'Cavabı seçməzdən əvvəl sualı bir də oxu.', slow.filter((x) => !x.ok && !x.blank && x.time < avg / 2))}
        {top('Uzun çəkən, amma səhv', 'Bu mövzuların qaydasını təkrar et.', slow.filter((x) => !x.ok && x.time > avg * 1.5))}
      </>}
    </div>
  );
}
