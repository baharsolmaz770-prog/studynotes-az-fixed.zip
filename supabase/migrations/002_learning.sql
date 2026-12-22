alter table public.student_answers add column if not exists time_spent int not null default 0;
create table if not exists public.mistake_reviews (
  profile_id uuid references public.profiles(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  correct_count int not null default 0,
  due_at timestamptz not null default now(),
  primary key (profile_id, question_id));
create table if not exists public.goals (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  target int not null check (target between 1 and 300),
  exam_date date not null);
alter table public.mistake_reviews enable row level security;
alter table public.goals enable row level security;
