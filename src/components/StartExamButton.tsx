'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function StartExamButton({ examId, label }: { examId: string; label: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setLoading(true);
    setError('');
    const res = await fetch(`/api/exams/${examId}/start`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'Xəta baş verdi.');
      setLoading(false);
      return;
    }
    router.push(`/imtahan/${data.attemptId}`);
  }

  return (
    <div>
      <button onClick={start} disabled={loading} className="btn-primary w-full">{loading ? 'Açılır…' : label}</button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
