import Link from 'next/link';
import { db } from '@/lib/supabase/admin';
import { createExam } from '../actions';
import Flash from '@/components/Flash';
import { CATEGORY_LABEL, fmtDate } from '@/lib/utils';

export default async function Page({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  const sb = db();
  const [{ data: exams }, { data: subjects }] = await Promise.all([
    sb.from('exams').select('id, title, category, is_published, duration_minutes, created_at, subjects(name), questions(count)').order('created_at', { ascending: false }),
    sb.from('subjects').select('id, name').order('sort'),
  ]);
  const list = (exams ?? []) as unknown as Array<{
    id: string; title: string; category: string; is_published: boolean; duration_minutes: number | null; created_at: string;
    subjects: { name: string } | null; questions: { count: number }[];
  }>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Sınaqlar</h1>
      <Flash err={err} />

      <form action={createExam} className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="text-lg sm:col-span-2 lg:col-span-3">Yeni sınaq</h2>
        <div className="sm:col-span-2 lg:col-span-3"><label className="label">Ad</label><input name="title" required className="input" placeholder="Məs: Buraxılış sınağı №1" /></div>
        <div><label className="label">Kateqoriya</label>
          <select name="category" required className="input" defaultValue="buraxilis">
            <option value="buraxilis">Buraxılış sınağı (3 fənn, 300 bal)</option>
            <option value="ferdi">Fərdi fənn sınağı (100 bal)</option>
          </select>
        </div>
        <div><label className="label">Fənn (yalnız fərdi sınaq üçün)</label>
          <select name="subject_id" className="input" defaultValue=""><option value="">—</option>{(subjects ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </div>
        <div><label className="label">Vaxt (dəqiqə, boş = limitsiz)</label><input name="duration_minutes" type="number" min={1} className="input" /></div>
        <div><label className="label">Maks. cəhd sayı (boş = limitsiz)</label><input name="max_attempts" type="number" min={1} className="input" /></div>
        <div className="sm:col-span-2"><label className="label">Təsvir</label><input name="description" className="input" /></div>
        <div className="sm:col-span-2 lg:col-span-3"><button className="btn-primary">Yarat və sual əlavə etməyə keç</button></div>
      </form>

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[720px]">
          <thead className="border-b bg-slate-50"><tr><th className="th">Ad</th><th className="th">Kateqoriya</th><th className="th">Fənn</th><th className="th">Suallar</th><th className="th">Vaxt</th><th className="th">Status</th><th className="th">Yaradılıb</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.length === 0 && <tr><td className="td text-slate-500" colSpan={7}>Hələ sınaq yoxdur.</td></tr>}
            {list.map((e) => (
              <tr key={e.id}>
                <td className="td font-medium"><Link href={`/admin/sinaqlar/${e.id}`} className="text-navy-800 hover:underline">{e.title}</Link></td>
                <td className="td">{CATEGORY_LABEL[e.category]}</td>
                <td className="td">{e.subjects?.name ?? 'Hər üç fənn'}</td>
                <td className="td">{e.questions?.[0]?.count ?? 0}</td>
                <td className="td">{e.duration_minutes ? `${e.duration_minutes} dəq` : '—'}</td>
                <td className="td"><span className={`badge ${e.is_published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{e.is_published ? 'Yayımda' : 'Gizli'}</span></td>
                <td className="td text-xs">{fmtDate(e.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
