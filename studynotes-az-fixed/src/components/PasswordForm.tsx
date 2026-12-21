'use client';
import { useState } from 'react';

export default function PasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (f.next !== f.next2) return setMsg({ ok: false, text: 'Yeni şifrələr üst-üstə düşmür.' });
    setLoading(true);
    const res = await fetch('/api/profile/password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current: f.current, next: f.next }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.ok) { setMsg({ ok: true, text: 'Şifrə dəyişdirildi.' }); form.reset(); }
    else setMsg({ ok: false, text: data.error ?? 'Xəta baş verdi.' });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div><label className="label">Cari şifrə</label><input name="current" type="password" required className="input" autoComplete="current-password" /></div>
      <div><label className="label">Yeni şifrə</label><input name="next" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div><label className="label">Yeni şifrənin təkrarı</label><input name="next2" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      {msg && <p className={`rounded-lg p-3 text-sm ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      <button disabled={loading} className="btn-primary">{loading ? '…' : 'Şifrəni dəyiş'}</button>
    </form>
  );
}
