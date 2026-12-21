import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { generateStudentCode, isEmail, normalizePhone, sha256 } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return err('Yanlış sorğu.');

  const first = String(body.firstName ?? '').trim();
  const last = String(body.lastName ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const phone = normalizePhone(String(body.phone ?? ''));
  const grade = Number(body.grade);
  const password = String(body.password ?? '');
  const password2 = String(body.password2 ?? '');

  if (first.length < 2 || last.length < 2) return err('Ad və soyad daxil edin.');
  if (!isEmail(email)) return err('E-mail düzgün deyil.');
  if (!phone) return err('Telefon nömrəsi düzgün deyil (məs. 050 123 45 67).');
  if (!Number.isInteger(grade) || grade < 1 || grade > 11) return err('Sinfi seçin.');
  if (password.length < 8) return err('Şifrə ən azı 8 simvol olmalıdır.');
  if (password !== password2) return err('Şifrələr üst-üstə düşmür.');

  // ── 1. Ödəniş təsdiqlənibmi? (token: gizli sorğu gövdəsi və ya cookie) ──
  const jar = await cookies();
  const token = String(body.token || jar.get('sn_claim')?.value || '');
  if (!token) return err('Ödəniş tapılmadı. Əvvəlcə ödəniş edin.', 402);

  const sb = db();
  const { data: pay } = await sb
    .from('payments')
    .select('id')
    .eq('claim_hash', sha256(token))
    .eq('status', 'paid')
    .is('profile_id', null)
    .maybeSingle();
  if (!pay) return err('Təsdiqlənmiş ödəniş tapılmadı və ya artıq istifadə olunub.', 402);

  // ── 2. Təkrarlanma yoxlaması ──
  const { data: dup } = await sb.from('profiles').select('id').or(`email.eq.${email},phone.eq.${phone}`).limit(1);
  if (dup && dup.length) return err('Bu e-mail və ya telefon nömrəsi ilə hesab artıq mövcuddur.', 409);

  // ── 3. Auth istifadəçisi ──
  const { data: created, error: aErr } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (aErr || !created.user) {
    const exists = aErr?.message?.toLowerCase().includes('already');
    return err(exists ? 'Bu e-mail ilə hesab artıq mövcuddur.' : 'Hesab yaradıla bilmədi.', exists ? 409 : 500);
  }
  const userId = created.user.id;
  const rollback = () => sb.auth.admin.deleteUser(userId);

  // ── 4. Profil (unikal şagird kodu ilə) ──
  let studentCode = '';
  let profileOk = false;
  for (let i = 0; i < 6 && !profileOk; i++) {
    studentCode = generateStudentCode();
    const { error } = await sb.from('profiles').insert({
      id: userId, role: 'student', student_code: studentCode,
      first_name: first, last_name: last, phone, email, grade,
    });
    if (!error) profileOk = true;
    else if (error.code === '23505' && !String(error.message).includes('student_code')) {
      await rollback();
      return err('Bu e-mail və ya telefon nömrəsi ilə hesab artıq mövcuddur.', 409);
    } else if (error.code !== '23505') {
      await rollback();
      return err('Profil yaradıla bilmədi.', 500);
    }
  }
  if (!profileOk) { await rollback(); return err('Profil yaradıla bilmədi.', 500); }

  // ── 5. Ödənişi hesaba bağla (atomik: yalnız hələ bağlanmayıbsa) ──
  const { data: claimed } = await sb
    .from('payments')
    .update({ profile_id: userId, claimed_at: new Date().toISOString() })
    .eq('id', pay.id)
    .eq('status', 'paid')
    .is('profile_id', null)
    .select('id');
  if (!claimed || claimed.length !== 1) {
    await rollback(); // profil cascade ilə silinir
    return err('Bu ödəniş artıq başqa hesaba bağlanıb.', 409);
  }

  // ── 6. Daxil et ──
  const sbUser = await supabaseServer();
  await sbUser.auth.signInWithPassword({ email, password });
  jar.delete('sn_claim');

  return NextResponse.json({ ok: true, redirectUrl: '/panel', studentCode });
}
