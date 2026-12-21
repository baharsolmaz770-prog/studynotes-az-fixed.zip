import 'server-only';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { db } from '@/lib/supabase/admin';

export type Profile = {
  id: string;
  role: 'student' | 'admin';
  student_code: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string;
  grade: number | null;
  is_active: boolean;
  created_at: string;
};

export async function getSessionProfile(): Promise<Profile | null> {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await db().from('profiles').select('*').eq('id', user.id).maybeSingle();
  return (data as Profile) ?? null;
}

export async function hasPaid(profileId: string): Promise<boolean> {
  const { data } = await db()
    .from('payments')
    .select('id')
    .eq('profile_id', profileId)
    .eq('status', 'paid')
    .limit(1);
  return !!data && data.length > 0;
}

/** API route-ları üçün: null qaytarırsa 401/403 ver. */
export async function authStudent(): Promise<Profile | null> {
  const p = await getSessionProfile();
  if (!p || p.role !== 'student' || !p.is_active) return null;
  if (!(await hasPaid(p.id))) return null;
  return p;
}

export async function authAdmin(): Promise<Profile | null> {
  const p = await getSessionProfile();
  if (!p || p.role !== 'admin' || !p.is_active) return null;
  return p;
}

/** Səhifələr üçün (redirect edir). */
export async function requireStudent(): Promise<Profile> {
  const p = await getSessionProfile();
  if (!p) redirect('/daxil-ol');
  if (p.role === 'admin') redirect('/admin');
  if (!p.is_active) redirect('/daxil-ol?xeta=deaktiv');
  if (!(await hasPaid(p.id))) redirect('/odenis');
  return p;
}

export async function requireAdmin(): Promise<Profile> {
  const p = await getSessionProfile();
  if (!p) redirect('/daxil-ol');
  if (p.role !== 'admin' || !p.is_active) redirect('/panel');
  return p;
}
