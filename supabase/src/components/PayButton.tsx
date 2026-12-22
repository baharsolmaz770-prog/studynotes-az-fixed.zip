'use client';
import { useState } from 'react';

export default function PayButton({ disabled }: { disabled?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function pay() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payment/checkout', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Xəta baş verdi.');
      window.location.href = data.redirectUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xəta baş verdi.');
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={pay} disabled={disabled || loading} className="btn-primary w-full py-3 text-base">
        {loading ? 'Yönləndirilir…' : 'Kartla ödə və qeydiyyatdan keç'}
      </button>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
