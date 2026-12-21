'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function Form() {
  const sp = useSearchParams();
  const [error, setError] = useState(sp.get('xeta') === 'deaktiv' ? 'Hesabınız deaktiv edilib.' : '');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'Xəta baş verdi.');
      setLoading(false);
      return;
    }
    window.location.href = data.redirectUrl;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div><label className="label">E-mail və ya telefon</label><input name="identifier" required className="input" autoComplete="username" /></div>
      <div><label className="label">Şifrə</label><input name="password" type="password" required className="input" autoComplete="current-password" /></div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="btn-primary w-full py-3">{loading ? 'Yoxlanılır…' : 'Daxil ol'}</button>
      <p className="text-center text-sm text-slate-600">
        Hesabın yoxdur? <Link href="/odenis" className="font-semibold text-navy-800 underline">Giriş paketini al</Link>
      </p>
    </form>
  );
}

export default function Page() {
  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <div className="card">
        <h1 className="mb-6 text-2xl">Daxil ol</h1>
        <Suspense><Form /></Suspense>
      </div>
    </section>
  );
}
