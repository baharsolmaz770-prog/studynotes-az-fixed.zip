import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth';

export async function POST(req: Request) {
  const me = await getSessionProfile();
  if (!me) return NextResponse.json({ error: 'Daxil olun.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const current = String(body?.current ?? '');
  const next = String(body?.next ?? '');
  if (next.length < 8) return NextResponse.json({ error: 'Yeni şifrə ən azı 8 simvol olmalıdır.' }, { status: 400 });

  const sb = await supabaseServer();
  const { error: e1 } = await sb.auth.signInWithPassword({ email: me.email, password: current });
  if (e1) return NextResponse.json({ error: 'Cari şifrə yanlışdır.' }, { status: 400 });
  const { error } = await sb.auth.updateUser({ password: next });
  if (error) return NextResponse.json({ error: 'Şifrə dəyişdirilə bilmədi.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
