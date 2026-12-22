import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { db } from '@/lib/supabase/admin';
import { loadHistory } from '@/lib/learning';
import { saveGoal } from '../actions';

export default async function Page() {
  const me = await requireStudent();
  const h = await loadHistory(me.id);
  const { data: goal } = await db().from('goals').select('*').eq('profile_id', me.id).maybeSingle();
  const pct = (items: typeof h) => Math.round((items.filter((x) => x.ok).length / (items.length || 1)) * 100);
  const need = goal ? Math.round(goal.target / 3) : 0;
  const subjects = [...new Set(h.map((x) => x.subject))];
  const weak = [...new Set(h.map((x) => `${x.subject}: ${x.topic}`))]
    .map((name) => ({ name, p: pct(h.filter((x) => `${x.subject}: ${x.topic}` === name)) }))
    .filter((t) => t.p < 100).sort((a, b) => a.p - b.p).slice(0, 3);
  const days = goal ? Math.max(0, Math.ceil((new Date(goal.exam_date).getTime() - Date.now()) / 864e5)) : 0;
  const exams = new Set(h.map((x) => x.attempt)).size;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">🚀 300-ə yol xəritəsi</h1>
      <form action={saveGoal} className="card flex flex-wrap items-end gap-3">
        <label className="label">Hədəf bal<input name="target" type="number" min={1} max={300} required defaultValue={goal?.target} className="input" /></label>
        <label className="label">İmtahan tarixi<input name="date" type="date" required defaultValue={goal?.exam_date} className="input" /></label>
        <button className="btn-primary">Yadda saxla</button>
      </form>
      {goal && <p className="card">İmtahana {days} gün qalıb.</p>}
      <section className="card">
        <h2 className="mb-2">Cari səviyyə (düzgün cavab faizi, DİM balı deyil)</h2>
        {!h.length && <Link href="/panel/sinaqlar" className="btn-primary">İlk sınağa başla</Link>}
        {subjects.map((s) => {
          const v = pct(h.filter((x) => x.subject === s && x.n === Math.max(...h.filter((y) => y.subject === s).map((y) => y.n))));
          return (
            <div key={s} className="mb-3 text-sm">
              {s}: {v}%{goal && `, hədəfə ${Math.max(0, need - v)}% qalır`}
              <div className="h-3 rounded-full bg-slate-100"><div className="h-3 rounded-full bg-gradient-to-r from-emerald-400 to-sky-500" style={{ width: `${v}%` }} /></div>
            </div>
          );
        })}
      </section>
      <section className="card">
        <h2 className="mb-2">Tapşırıqlar</h2>
        {weak.map((t) => <p key={t.name}>📌 Bu gün: <Link href="/panel/sehvler" className="underline">{t.name}</Link> üzrə səhvləri təkrar et ({t.p}%)</p>)}
        <p>🗓️ Bu həftə: 1 sınaq ver və nəticəni analiz et.</p>
      </section>
      <section className="card flex flex-wrap gap-2">
        {[1, 3, 5, 10].map((n) => <span key={n} className={`badge ${exams >= n ? 'bg-amber-300' : 'bg-slate-100 text-slate-400'}`}>🏅 {n} sınaq</span>)}
      </section>
    </div>
  );
}
