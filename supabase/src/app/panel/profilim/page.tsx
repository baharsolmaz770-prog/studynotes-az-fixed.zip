import { requireStudent } from '@/lib/auth';
import PasswordForm from '@/components/PasswordForm';
import { fmtDate } from '@/lib/utils';

export default async function Page() {
  const me = await requireStudent();
  const rows: [string, string][] = [
    ['Ad', me.first_name], ['Soyad', me.last_name], ['Sinif', me.grade ? `${me.grade}-ci sinif` : '—'],
    ['Telefon', me.phone ?? '—'], ['E-mail', me.email], ['Şagird ID', me.student_code], ['Qeydiyyat tarixi', fmtDate(me.created_at)],
  ];
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card">
        <h1 className="mb-4 text-xl">Profilim</h1>
        <dl className="divide-y divide-slate-100 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-2.5"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">✓ Daimi giriş aktivdir — əlavə ödəniş tələb olunmur.</p>
      </div>
      <div className="card">
        <h2 className="mb-4 text-xl">Şifrəni dəyiş</h2>
        <PasswordForm />
      </div>
    </div>
  );
}
