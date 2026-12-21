-- studynotes.az — verilənlər bazası sxemi
-- Supabase SQL Editor-da bütöv işlət.

create extension if not exists pgcrypto;

-- ───────────────────────── Ayarlar ─────────────────────────
create table if not exists public.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
-- Qiymət admin paneldən təyin olunana qədər 0-dır. 0 olduqda ödəniş başladıla bilməz.
insert into public.settings (key, value) values ('access_price_azn', '0'), ('currency', 'AZN')
on conflict (key) do nothing;

-- ───────────────────────── Profillər ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student','admin')),
  student_code text not null unique,
  first_name text not null,
  last_name text not null,
  phone text unique,
  email text not null unique,
  grade int check (grade between 1 and 11),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Ödənişlər ─────────────────────────
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_ref text,
  amount_azn numeric(10,2) not null check (amount_azn > 0),
  currency text not null default 'AZN',
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled')),
  claim_hash text not null unique,          -- qeydiyyat tokeninin SHA-256 hash-i
  profile_id uuid unique references public.profiles(id) on delete set null,  -- bir ödəniş = bir hesab
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  claimed_at timestamptz,
  raw jsonb
);
create unique index if not exists payments_provider_ref_uq
  on public.payments(provider, provider_ref) where provider_ref is not null;

-- Ödəniş hesaba bağlandıqdan sonra başqa hesaba keçirilə bilməz.
create or replace function public.payments_lock_profile() returns trigger language plpgsql as $$
begin
  if old.profile_id is not null and new.profile_id is distinct from old.profile_id then
    raise exception 'Ödəniş artıq hesaba bağlanıb';
  end if;
  if old.status = 'paid' and new.status <> 'paid' then
    raise exception 'Təsdiqlənmiş ödənişin statusu dəyişdirilə bilməz';
  end if;
  return new;
end $$;
drop trigger if exists trg_payments_lock on public.payments;
create trigger trg_payments_lock before update on public.payments
  for each row execute function public.payments_lock_profile();

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payment_id uuid references public.payments(id) on delete set null,
  payload jsonb,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ───────────────────────── Fənn / mövzu ─────────────────────────
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  sort int not null default 0
);
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  unique (subject_id, name)
);

-- ───────────────────────── Sınaqlar ─────────────────────────
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null check (category in ('buraxilis','ferdi')),
  subject_id uuid references public.subjects(id),
  duration_minutes int check (duration_minutes is null or duration_minutes > 0),
  max_attempts int check (max_attempts is null or max_attempts > 0),   -- null = limitsiz
  is_published boolean not null default false,
  pdf_path text,
  pdf_visible boolean not null default false,
  created_at timestamptz not null default now(),
  check (category = 'buraxilis' or subject_id is not null)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  topic_id uuid references public.topics(id) on delete set null,
  position int not null default 0,
  body text not null,
  image_path text,
  points numeric(6,2) not null default 1 check (points > 0),
  explanation text,
  created_at timestamptz not null default now()
);
create index if not exists questions_exam_idx on public.questions(exam_id, position);

create table if not exists public.answer_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null check (label in ('A','B','C','D','E')),
  body text not null,
  is_correct boolean not null default false,
  unique (question_id, label)
);
create unique index if not exists answer_options_one_correct
  on public.answer_options(question_id) where is_correct;

-- ───────────────────────── Cəhdlər / cavablar / nəticələr ─────────────────────────
-- Nəticələr heç vaxt silinməsin deyə exam/profil üzrə "restrict".
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  exam_id uuid not null references public.exams(id) on delete restrict,
  attempt_no int not null,
  status text not null default 'in_progress' check (status in ('in_progress','submitted')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  submitted_at timestamptz,
  unique (profile_id, exam_id, attempt_no)
);
create unique index if not exists attempts_one_active
  on public.exam_attempts(profile_id, exam_id) where status = 'in_progress';

create table if not exists public.student_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  option_id uuid references public.answer_options(id) on delete set null,
  flagged boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references public.exam_attempts(id) on delete restrict,
  profile_id uuid not null references public.profiles(id) on delete restrict,
  exam_id uuid not null references public.exams(id) on delete restrict,
  total_score numeric(8,2) not null,
  max_score numeric(8,2) not null,
  correct int not null,
  wrong int not null,
  blank int not null,
  accuracy numeric(5,1) not null,
  duration_seconds int not null,
  subject_breakdown jsonb not null default '{}'::jsonb,
  topic_breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists results_profile_idx on public.exam_results(profile_id, created_at);

-- ───────────────────────── RLS ─────────────────────────
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active)
$$;

create or replace function public.has_access() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.payments pay join public.profiles p on p.id = pay.profile_id
    where pay.profile_id = auth.uid() and pay.status = 'paid' and p.is_active
  )
$$;

alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.answer_options enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.student_answers enable row level security;
alter table public.exam_results enable row level security;

-- Admin: hər şey
create policy admin_all_settings on public.settings for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_profiles on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_payments on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_events on public.payment_events for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_subjects on public.subjects for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_topics on public.topics for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_exams on public.exams for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_questions on public.questions for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_options on public.answer_options for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_attempts on public.exam_attempts for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_answers on public.student_answers for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_results on public.exam_results for all using (public.is_admin()) with check (public.is_admin());

-- Şagird: yalnız öz məlumatı (yazma yoxdur — bütün yazmalar serverdən service-role ilə)
create policy self_profile on public.profiles for select using (id = auth.uid());
create policy self_payment on public.payments for select using (profile_id = auth.uid());
create policy read_subjects on public.subjects for select to authenticated using (true);
create policy read_topics on public.topics for select to authenticated using (true);
create policy read_published_exams on public.exams for select to authenticated
  using (is_published and public.has_access());
create policy self_attempts on public.exam_attempts for select using (profile_id = auth.uid());
create policy self_answers on public.student_answers for select using (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.profile_id = auth.uid())
);
create policy self_results on public.exam_results for select using (profile_id = auth.uid());
-- questions və answer_options üçün şagird siyasəti YOXDUR: düzgün cavablar heç vaxt
-- brauzerə getməsin deyə suallar yalnız server API-si (service-role) ilə, is_correct olmadan verilir.

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values
  ('question-images', 'question-images', true),
  ('exam-pdfs', 'exam-pdfs', false)
on conflict (id) do nothing;

-- ───────────────────────── Başlanğıc data ─────────────────────────
insert into public.subjects (code, name, sort) values
  ('az', 'Azərbaycan dili', 1),
  ('math', 'Riyaziyyat', 2),
  ('en', 'İngilis dili', 3)
on conflict (code) do nothing;

insert into public.topics (subject_id, name)
select s.id, t.name from public.subjects s
join (values
  ('az','Orfoqrafiya'),('az','Qrammatika'),('az','Leksika'),('az','Mətn analizi'),
  ('math','Faizlər'),('math','Tənliklər'),('math','Həndəsə'),('math','Funksiyalar'),('math','Ədədlər'),
  ('en','Grammar'),('en','Vocabulary'),('en','Reading')
) as t(code, name) on t.code = s.code
on conflict (subject_id, name) do nothing;

-- ───────────────────────── İlk admin ─────────────────────────
-- 1) Supabase Dashboard -> Authentication -> Users -> "Add user" (email + şifrə, "Auto confirm" işarələ)
-- 2) Aşağıdakı sorğunu öz e-mailinlə işlət:
--
-- insert into public.profiles (id, role, student_code, first_name, last_name, email)
-- select id, 'admin', 'ADMIN-001', 'Admin', 'Admin', email from auth.users where email = 'SENIN@EMAILIN.az';
