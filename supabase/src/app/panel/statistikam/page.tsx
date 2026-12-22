import Link from 'next/link';
import { requireStudent } from '@/lib/auth';
import { loadResults } from '@/lib/queries';
import { aggregate, recommendations } from '@/lib/stats';
import { ProgressLine, SubjectBars, TopicBars } from '@/components/Charts';
import { num } from '@/lib/utils';

export default async function Page() {
  const me = await requireStudent();
  const results = await loadResults(me.id);
  const agg = aggregate(results);

  if (!agg)
    return (
      <div className="card text-center">
        <h1 className="text-xl">Statistikam</h1>
        <p className="mt-2 text-slate-600">Statistika görmək üçün ilk sınağını həll et.</p>
        <Link href="/panel/sinaqlar" className="btn-primary mt-4">Sınaqlara keç</Link>
      </div>
    );

  const diff = agg.previousPercent === null ? null : Math.round((agg.last.percent - agg.previousPercent) * 10) / 10;
  const topicData = agg.topics.map((t) => ({ name: `${t.subjectName} — ${t.topicName}`, percent: t.percent }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Statistikam</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Box label="Həll edilmiş sınaq" value={String(agg.count)} />
        <Box label="Orta nəticə" value={`${agg.avgPercent}%`} />
        <Box label="Ən yüksək" value={`${num(agg.best.result.total_score)}/${num(agg.best.result.max_score)}`} sub={`${agg.best.percent}%`} />
        <Box label="Ən son" value={`${num(agg.last.result.total_score)}/${num(agg.last.result.max_score)}`} sub={`${agg.last.percent}%`} />
      </div>

      {diff !== null && (
        <div className={`card ${diff >= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
          <p className="text-sm">
            Əvvəlki sınaqla müqayisədə: <b className={diff >= 0 ? 'text-green-700' : 'text-red-700'}>{diff >= 0 ? '+' : ''}{diff} faiz bəndi</b>
          </p>
        </div>
      )}

      <div className="card">
        <h2 className="mb-3 text-lg">Fənlər üzrə ümumi orta bal</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {agg.subjectAvgs.map((s) => (
            <div key={s.name} className="rounded-xl bg-ice-50 p-4">
              <p className="text-sm text-slate-600">{s.name}</p>
              <p className="text-xl font-bold text-navy-900">{s.avgScore} <span className="text-sm font-normal text-slate-500">/ {s.avgMax}</span></p>
            </div>
          ))}
        </div>
        <div className="mt-4"><SubjectBars data={agg.subjectAvgs.map((s) => ({ name: s.name, score: s.avgScore, max: s.avgMax }))} /></div>
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg">İnkişaf qrafiki</h2>
        {agg.count > 1 ? <ProgressLine data={agg.progress} /> : (
          <p className="text-sm text-slate-600">Hələlik yalnız bir sınaq həll edilib: <b>{agg.last.result.exams?.title}</b> — {agg.last.percent}%. Müqayisəli qrafik bir neçə sınaqdan sonra aktivləşəcək.</p>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg">Mövzular üzrə ümumi uğur faizi</h2>
        {topicData.length ? <TopicBars data={topicData} /> : <p className="text-sm text-slate-500">Mövzu məlumatı yoxdur.</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 text-lg text-red-700">Ən zəif mövzular</h2>
          {agg.weakest.length ? <ul className="space-y-2 text-sm">{agg.weakest.map((t) => <li key={t.subjectName + t.topicName} className="flex justify-between"><span>{t.subjectName} — {t.topicName}</span><b>{t.percent}%</b></li>)}</ul> : <p className="text-sm text-slate-500">Zəif mövzu yoxdur.</p>}
        </div>
        <div className="card">
          <h2 className="mb-3 text-lg text-green-700">Ən güclü mövzular</h2>
          {agg.strongest.length ? <ul className="space-y-2 text-sm">{agg.strongest.map((t) => <li key={t.subjectName + t.topicName} className="flex justify-between"><span>{t.subjectName} — {t.topicName}</span><b>{t.percent}%</b></li>)}</ul> : <p className="text-sm text-slate-500">Hələ kifayət qədər məlumat yoxdur.</p>}
        </div>
      </div>

      <div className="card bg-ice-50">
        <h2 className="mb-3 text-lg">Tövsiyələr</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">{recommendations(agg.topics).map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
    </div>
  );
}

function Box({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-navy-900">{value}</p>
      {sub && <p className="text-sm text-slate-500">{sub}</p>}
    </div>
  );
}
