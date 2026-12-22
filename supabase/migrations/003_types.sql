alter table public.questions add column if not exists kind text not null default 'closed' check (kind in ('closed','coded','written')), add column if not exists answer_key text;
alter table public.student_answers add column if not exists text_answer text, add column if not exists fraction numeric, add column if not exists ai_note text;
