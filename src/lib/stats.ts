import type { SubjectStat, TopicStat } from '@/lib/grading';
import { num, round1 } from '@/lib/utils';

export type ResultRow = {
  id: string;
  attempt_id: string;
  exam_id: string;
  total_score: number | string;
  max_score: number | string;
  correct: number;
  wrong: number;
  blank: number;
  accuracy: number | string;
  duration_seconds: number;
  subject_breakdown: Record<string, SubjectStat>;
  topic_breakdown: Record<string, TopicStat>;
  created_at: string;
  exams?: { title: string; category: string } | null;
};

export const pct = (r: ResultRow) => {
  const max = num(r.max_score);
  return max ? round1((num(r.total_score) / max) * 100) : 0;
};

export function mergeTopics(results: ResultRow[]): TopicStat[] {
  const acc = new Map<string, TopicStat>();
  for (const r of results) {
    for (const t of Object.values(r.topic_breakdown ?? {})) {
      const key = `${t.subjectName}::${t.topicName}`;
      const cur = acc.get(key) ?? { ...t, correct: 0, wrong: 0, blank: 0, total: 0, percent: 0 };
      cur.correct += t.correct; cur.wrong += t.wrong; cur.blank += t.blank; cur.total += t.total;
      acc.set(key, cur);
    }
  }
  const list = [...acc.values()];
  list.forEach((t) => (t.percent = t.total ? round1((t.correct / t.total) * 100) : 0));
  return list.sort((a, b) => a.percent - b.percent);
}

export function recommendations(topics: TopicStat[]): string[] {
  const out: string[] = [];
  for (const t of topics) {
    const label = `${t.subjectName} — ${t.topicName}`;
    if (t.percent < 50)
      out.push(`${label} mövzusunda nəticən aşağıdır (${t.percent}%). Bu mövzunu təkrar etməyin və uyğun sınaqlar həll etməyin tövsiyə olunur.`);
    else if (t.percent < 75)
      out.push(`${label} mövzusunda nəticən ortadır (${t.percent}%). Səhv etdiyin sualları təkrar nəzərdən keçir.`);
  }
  if (!out.length && topics.length) out.push('Bütün mövzularda nəticən yaxşıdır. Daha çətin sınaqlarla özünü yoxlamağa davam et.');
  return out.slice(0, 6);
}

export function aggregate(results: ResultRow[]) {
  // results: köhnədən yeniyə
  const count = results.length;
  if (!count) return null;
  const percents = results.map(pct);
  const avgPercent = round1(percents.reduce((a, b) => a + b, 0) / count);
  const bestIdx = percents.indexOf(Math.max(...percents));
  const last = results[count - 1];

  const subj = new Map<string, { sum: number; max: number; n: number }>();
  for (const r of results)
    for (const s of Object.values(r.subject_breakdown ?? {})) {
      const c = subj.get(s.name) ?? { sum: 0, max: 0, n: 0 };
      c.sum += s.score; c.max += s.max; c.n += 1;
      subj.set(s.name, c);
    }
  const subjectAvgs = [...subj.entries()].map(([name, c]) => ({
    name,
    avgScore: round1(c.sum / c.n),
    avgMax: round1(c.max / c.n),
    percent: c.max ? round1((c.sum / c.max) * 100) : 0,
  }));

  const topics = mergeTopics(results);
  const progress = results.map((r, i) => ({
    label: `#${i + 1}`,
    title: r.exams?.title ?? 'Sınaq',
    percent: pct(r),
  }));

  return {
    count,
    avgPercent,
    best: { result: results[bestIdx], percent: percents[bestIdx] },
    last: { result: last, percent: percents[count - 1] },
    previousPercent: count > 1 ? percents[count - 2] : null,
    subjectAvgs,
    topics,
    weakest: topics.slice(0, 3).filter((t) => t.percent < 75),
    strongest: [...topics].reverse().slice(0, 3).filter((t) => t.percent >= 60),
    progress,
  };
}
