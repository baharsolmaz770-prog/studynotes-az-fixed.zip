import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { authAdmin } from '@/lib/auth';
import { CATEGORY_LABEL, fmtDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const esc = (v: unknown) => {
  const s = String(v ?? '');
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET() {
  if (!(await authAdmin())) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 403 });

  const { data } = await db()
    .from('exam_results')
    .select('*, profiles(student_code, first_name, last_name, grade, phone, email), exams(title, category)')
    .order('created_at', { ascending: false })
    .limit(20000);

  type Row = {
    created_at: string; total_score: number; max_score: number; correct: number; wrong: number; blank: number;
    accuracy: number; duration_seconds: number;
    subject_breakdown: Record<string, { name: string; score: number; max: number }>;
    profiles: { student_code: string; first_name: string; last_name: string; grade: number; phone: string; email: string } | null;
    exams: { title: string; category: string } | null;
  };
  const rows = (data ?? []) as unknown as Row[];

  const head = ['Şagird ID','Ad','Soyad','Sinif','Telefon','E-mail','Sınaq','Kateqoriya','Tarix','Bal','Maks. bal','Düzgün','Səhv','Boş','Dəqiqlik %','Müddət (san)','Fənlər üzrə bal'];
  const lines = [head.map(esc).join(';')];
  for (const r of rows) {
    const subj = Object.values(r.subject_breakdown ?? {}).map((s) => `${s.name}: ${s.score}/${s.max}`).join(' | ');
    lines.push([
      r.profiles?.student_code, r.profiles?.first_name, r.profiles?.last_name, r.profiles?.grade,
      r.profiles?.phone, r.profiles?.email, r.exams?.title, CATEGORY_LABEL[r.exams?.category ?? ''] ?? '',
      fmtDate(r.created_at), r.total_score, r.max_score, r.correct, r.wrong, r.blank, r.accuracy, r.duration_seconds, subj,
    ].map(esc).join(';'));
  }
  // UTF-8 BOM → Excel Azərbaycan hərflərini düzgün açır; ";" ayırıcı Azərbaycan regionunda Excel üçün uyğundur.
  return new NextResponse('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="neticeler-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
