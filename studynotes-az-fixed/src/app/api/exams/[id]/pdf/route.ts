import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { authAdmin, authStudent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await authAdmin();
  const student = admin ? null : await authStudent();
  if (!admin && !student) return NextResponse.json({ error: 'İcazə yoxdur.' }, { status: 401 });

  const { data: exam } = await db().from('exams').select('pdf_path, pdf_visible, is_published').eq('id', id).maybeSingle();
  if (!exam?.pdf_path) return NextResponse.json({ error: 'PDF yoxdur.' }, { status: 404 });
  if (!admin && !(exam.is_published && exam.pdf_visible)) return NextResponse.json({ error: 'PDF əlçatan deyil.' }, { status: 403 });

  const { data } = await db().storage.from('exam-pdfs').createSignedUrl(exam.pdf_path, 120);
  if (!data?.signedUrl) return NextResponse.json({ error: 'PDF açıla bilmədi.' }, { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
