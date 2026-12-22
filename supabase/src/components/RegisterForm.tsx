'use client';
import { useState } from 'react';

export default function RegisterForm({ token }: { token: string }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setLoading(true);
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, token }),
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
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div><label className="label">Ad</label><input name="firstName" required className="input" autoComplete="given-name" /></div>
      <div><label className="label">Soyad</label><input name="lastName" required className="input" autoComplete="family-name" /></div>
      <div><label className="label">Telefon nömrəsi</label><input name="phone" required inputMode="tel" placeholder="050 123 45 67" className="input" autoComplete="tel" /></div>
      <div><label className="label">E-mail</label><input name="email" type="email" required className="input" autoComplete="email" /></div>
      <div className="sm:col-span-2">
        <label className="label">Sinif</label>
        <select name="grade" required defaultValue="" className="input">
          <option value="" disabled>Sinfi seç</option>
          {Array.from({ length: 11 }, (_, i) => i + 1).map((g) => <option key={g} value={g}>{g}-ci sinif</option>)}
        </select>
      </div>
      <div><label className="label">Şifrə</label><input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      <div><label className="label">Şifrənin təkrarı</label><input name="password2" type="password" required minLength={8} className="input" autoComplete="new-password" /></div>
      {error && <p className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="btn-primary sm:col-span-2 py-3">{loading ? 'Yaradılır…' : 'Hesabı yarat'}</button>
    </form>
  );
}
