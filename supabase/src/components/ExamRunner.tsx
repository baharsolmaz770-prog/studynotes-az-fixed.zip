'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type RunnerQuestion = {
  id: string;
  kind: string;
  subjectId: string;
  subjectName: string;
  body: string;
  imageUrl: string | null;
  points: number;
  options: { id: string; label: string; body: string }[];
};

type Patch = { optionId?: string | null; flagged?: boolean; textAnswer?: string };

export default function ExamRunner(props: {
  attemptId: string;
  title: string;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, string>;
  initialFlags: string[];
  initialTexts: Record<string, string>;
  deadlineAt: string | null;
  serverNow: string;
}) {
  const { attemptId, questions } = props;
  const router = useRouter();
  const storageKey = `sn_attempt_${attemptId}`;

  const [answers, setAnswers] = useState<Record<string, string>>(props.initialAnswers);
  const [flags, setFlags] = useState<Set<string>>(new Set(props.initialFlags));
  const [texts, setTexts] = useState(props.initialTexts);
  const [idx, setIdx] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [unsynced, setUnsynced] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);

  const dirty = useRef<Map<string, Patch>>(new Map());
  const flushing = useRef(false);
  const submitted = useRef(false);
  const offset = useRef(new Date(props.serverNow).getTime() - Date.now());

  const persistLocal = useCallback(
    (a: Record<string, string>, f: Set<string>) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ answers: a, flags: [...f], dirty: [...dirty.current.entries()] }));
      } catch { /* storage dolu/bağlıdır — server yadda saxlaması davam edir */ }
    },
    [storageKey],
  );

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      for (const [qid, patch] of [...dirty.current.entries()]) {
        const res = await fetch(`/api/attempts/${attemptId}/answer`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId: qid, ...patch }),
        });
        if (res.status === 409) { dirty.current.delete(qid); continue; } // bitib/vaxt keçib — təkrar etmə
        if (!res.ok) throw new Error('save');
        if (dirty.current.get(qid) === patch) dirty.current.delete(qid);
      }
      setOnline(true);
    } catch {
      setOnline(false);
    } finally {
      flushing.current = false;
      setUnsynced(dirty.current.size);
    }
  }, [attemptId]);

  // Açılışda: yerli (offline qalmış) dəyişiklikləri bərpa et və göndər
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { dirty?: [string, Patch][] };
        const valid = new Set(questions.map((q) => q.id));
        const a = { ...props.initialAnswers };
        const f = new Set(props.initialFlags);
        for (const [qid, p] of saved.dirty ?? []) {
          if (!valid.has(qid)) continue;
          dirty.current.set(qid, p);
          if ('optionId' in p) { if (p.optionId) a[qid] = p.optionId; else delete a[qid]; }
          if (typeof p.flagged === 'boolean') { if (p.flagged) f.add(qid); else f.delete(qid); }
        }
        setAnswers(a); setFlags(f);
        setTexts((t) => ({ ...t, ...Object.fromEntries((saved.dirty ?? []).filter(([, p]) => p.textAnswer !== undefined).map(([id, p]) => [id, p.textAnswer!])) }));
      }
    } catch { /* yoxla */ }
    flush();
    const t = setInterval(flush, 15000);
    const on = () => { setOnline(true); flush(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { clearInterval(t); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function queue(qid: string, patch: Patch, nextA: Record<string, string>, nextF: Set<string>) {
    dirty.current.set(qid, { ...(dirty.current.get(qid) ?? {}), ...patch });
    setUnsynced(dirty.current.size);
    persistLocal(nextA, nextF);
    flush();
  }

  function choose(q: RunnerQuestion, optionId: string) {
    const a = { ...answers };
    const same = a[q.id] === optionId;
    if (same) delete a[q.id]; else a[q.id] = optionId;
    setAnswers(a);
    queue(q.id, { optionId: same ? null : optionId }, a, flags);
  }

  function toggleFlag(q: RunnerQuestion) {
    const f = new Set(flags);
    const on = !f.has(q.id);
    if (on) f.add(q.id); else f.delete(q.id);
    setFlags(f);
    queue(q.id, { flagged: on }, answers, f);
  }

  const since = useRef(0);
  const current = useRef('');
  current.current = questions[idx].id;
  const saveTime = useCallback(async (questionId: string) => {
    const seconds = since.current ? Math.round((Date.now() - since.current) / 1000) : 0;
    if (seconds < 1) return;
    since.current = Date.now();
    await fetch(`/api/attempts/${attemptId}/answer`, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, addSeconds: seconds }),
    }).catch(() => {});
  }, [attemptId]);
  useEffect(() => {
    const id = questions[idx].id;
    since.current = document.hidden ? 0 : Date.now();
    const vis = () => {
      if (document.hidden) { saveTime(id); since.current = 0; } else since.current = Date.now();
    };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); saveTime(id); };
  }, [idx, questions, saveTime]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    setError('');
    try {
      await saveTime(current.current);
      await flush();
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, texts, flagged: [...flags] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Xəta');
      try { localStorage.removeItem(storageKey); } catch { /* */ }
      router.replace(data.redirectUrl);
    } catch (e) {
      submitted.current = false;
      setSubmitting(false);
      setError(e instanceof Error && e.message !== 'Xəta' ? e.message : 'Təhvil verilmədi. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.');
    }
  }, [answers, texts, flags, attemptId, flush, router, storageKey, saveTime]);

  // Taymer
  useEffect(() => {
    if (!props.deadlineAt) return;
    const end = new Date(props.deadlineAt).getTime();
    const tick = () => {
      const left = Math.max(0, Math.round((end - (Date.now() + offset.current)) / 1000));
      setRemaining(left);
      if (left === 0) submit();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [props.deadlineAt, submit]);

  const q = questions[idx];
  const answeredCount = Object.keys(answers).length + Object.values(texts).filter((t) => t.trim()).length;
  const groups = useMemo(() => {
    const g: { subjectId: string; name: string; items: { q: RunnerQuestion; i: number }[] }[] = [];
    questions.forEach((qq, i) => {
      let last = g[g.length - 1];
      if (!last || last.subjectId !== qq.subjectId) { last = { subjectId: qq.subjectId, name: qq.subjectName, items: [] }; g.push(last); }
      last.items.push({ q: qq, i });
    });
    return g;
  }, [questions]);

  const mm = remaining !== null ? String(Math.floor(remaining / 60)).padStart(2, '0') : '';
  const ss = remaining !== null ? String(remaining % 60).padStart(2, '0') : '';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-navy-900">{props.title}</p>
            <p className="text-xs text-slate-500">
              {answeredCount}/{questions.length} cavablandırılıb ·{' '}
              {online && unsynced === 0 ? <span className="text-green-600">✓ yadda saxlanıb</span>
                : <span className="text-amber-600">{online ? 'saxlanılır…' : 'offline — bağlantı bərpa olunanda göndəriləcək'}</span>}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {remaining !== null && (
              <span className={`rounded-lg px-3 py-1.5 font-mono text-lg font-bold ${remaining < 300 ? 'bg-red-100 text-red-700' : 'bg-ice-100 text-navy-800'}`}>{mm}:{ss}</span>
            )}
            <button onClick={() => setConfirm(true)} className="btn-primary">Bitir</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_300px]">
        <section className="card">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="badge bg-ice-100 text-navy-800">{q.subjectName}</span>
            <span className="text-slate-500">Sual {idx + 1} / {questions.length} · {q.points} bal</span>
          </div>
          <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-900">{q.body}</p>
          {q.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={q.imageUrl} alt="Sualın şəkli" className="mt-4 max-h-96 rounded-xl border border-slate-200" />
          )}
          <div className="mt-5 space-y-2.5">
            {q.kind !== 'closed' && (
              <textarea className="input" rows={q.kind === 'written' ? 8 : 1} maxLength={5000} placeholder="Cavabını yaz" value={texts[q.id] ?? ''}
                onChange={(ev) => { const v = ev.target.value; setTexts({ ...texts, [q.id]: v }); queue(q.id, { textAnswer: v }, answers, flags); }} />
            )}
            {q.options.map((o) => {
              const sel = answers[q.id] === o.id;
              return (
                <button key={o.id} onClick={() => choose(q, o.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition ${sel ? 'border-navy-700 bg-ice-100' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${sel ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-700'}`}>{o.label}</span>
                  <span className="pt-0.5 whitespace-pre-wrap">{o.body}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button onClick={() => toggleFlag(q)} className={`btn ${flags.has(q.id) ? 'bg-amber-400 text-navy-950' : 'btn-outline'}`}>
              {flags.has(q.id) ? '⚑ İşarə qoyulub' : '⚐ İşarələ'}
            </button>
            <div className="flex gap-2">
              <button disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="btn-outline">← Əvvəlki</button>
              <button disabled={idx === questions.length - 1} onClick={() => setIdx(idx + 1)} className="btn-primary">Növbəti →</button>
            </div>
          </div>
        </section>

        <aside className="card h-fit lg:sticky lg:top-24">
          <h2 className="mb-3 text-sm">Suallar</h2>
          {groups.map((g) => (
            <div key={g.subjectId} className="mb-3">
              {groups.length > 1 && <p className="mb-1.5 text-xs font-semibold text-slate-500">{g.name}</p>}
              <div className="grid grid-cols-6 gap-1.5">
                {g.items.map(({ q: qq, i }) => {
                  const done = !!answers[qq.id] || !!texts[qq.id]?.trim();
                  const fl = flags.has(qq.id);
                  return (
                    <button key={qq.id} onClick={() => setIdx(i)}
                      className={`relative h-9 rounded-lg border text-xs font-semibold ${done ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-600'} ${i === idx ? 'ring-2 ring-sky-400 ring-offset-1' : ''}`}>
                      {i + 1}
                      {fl && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border border-white bg-amber-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <ul className="mt-3 space-y-1 text-xs text-slate-600">
            <li><span className="mr-1.5 inline-block h-3 w-3 rounded bg-navy-800" />Cavablandırılıb</li>
            <li><span className="mr-1.5 inline-block h-3 w-3 rounded border border-slate-300 bg-white" />Cavablandırılmayıb</li>
            <li><span className="mr-1.5 inline-block h-3 w-3 rounded-full bg-amber-400" />İşarələnib</li>
          </ul>
        </aside>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div className="card w-full max-w-md">
            <h2 className="text-lg">İmtahanı bitirmək istəyirsən?</h2>
            <ul className="mt-3 space-y-1 text-sm">
              <li>Cavablandırılıb: <b>{answeredCount}</b></li>
              <li>Cavablandırılmayıb: <b className={questions.length - answeredCount ? 'text-red-600' : ''}>{questions.length - answeredCount}</b></li>
              <li>İşarələnib: <b>{flags.size}</b></li>
            </ul>
            <p className="mt-3 text-xs text-slate-500">Təhvil verdikdən sonra cavabları dəyişmək olmaz.</p>
            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button disabled={submitting} onClick={() => setConfirm(false)} className="btn-outline">Geri qayıt</button>
              <button disabled={submitting} onClick={submit} className="btn-primary">{submitting ? 'Təhvil verilir…' : 'Bəli, bitir'}</button>
            </div>
          </div>
        </div>
      )}
      {submitting && !confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 text-white">Vaxt bitdi. Nəticə hesablanır…</div>
      )}
    </div>
  );
}
