export default function Flash({ err, ok }: { err?: string; ok?: string }) {
  if (err) return <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>;
  if (ok) return <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{ok}</p>;
  return null;
}
