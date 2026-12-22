import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { hasPaid } from '@/lib/auth';
import { isEmail, normalizePhone } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const bad = () => NextResponse.json({ error: 'E-mail/telefon və ya şifrə yanlışdır.' }, { status: 401 });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const id = String(body?.identifier ?? '').trim();
  const password = String(body?.password ?? '');
  if (!id || !password) return bad();

  let email: string | null = null;
  if (isEmail(id)) email = id.toLowerCase();
  else {
    const phone = normalizePhone(id);
    if (phone) {
      const { data } = await db().from('profiles').select('email').eq('phone', phone).maybeSingle();
      email = data?.email ?? null;
    }
  }
  if (!email) return bad();

  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return bad();

  const { data: profile } = await db().from('profiles').select('role, is_active').eq('id', data.user.id).maybeSingle();
  if (!profile) {
    await sb.auth.signOut();
    return bad();
  }
  if (!profile.is_active) {
    await sb.auth.signOut();
    return NextResponse.json({ error: 'Hesabınız deaktiv edilib. Dəstək ilə əlaqə saxlayın.' }, { status: 403 });
  }
  if (profile.role === 'admin') return NextResponse.json({ redirectUrl: '/admin' });
  if (!(await hasPaid(data.user.id))) {
    await sb.auth.signOut();
    return NextResponse.json({ error: 'Bu hesab üçün təsdiqlənmiş ödəniş yoxdur.' }, { status: 402 });
  }
  return NextResponse.json({ redirectUrl: '/panel' });
}
