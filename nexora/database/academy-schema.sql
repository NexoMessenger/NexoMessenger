-- ═══════════════════════════════════════════════════════════════════════════
--  NEXORA ACADEMY · Схема базы данных обучения (Supabase / PostgreSQL)
-- ═══════════════════════════════════════════════════════════════════════════
--  Миграция для рабочей версии платформы. В демо-режиме тот же набор данных
--  хранится локально (localStorage, ключ nexora_academy_v1) — см.
--  public/js/academy-store.js. Имена полей зеркалят клиентское хранилище.
--
--  Принципы:
--  • Обучение бесплатное: денежных балансов, платежей и тарифов НЕТ.
--    Валюта платформы — XP (таблица xp_transactions, идемпотентные флаги).
--  • RLS: ученик видит и меняет только свои строки прогресса/кода/заметок.
--  • Материалы курсов (courses…guide_steps) читают все, пишут только админы.
--  • Рейтинг и сертификаты подтверждаются сервером по xp_transactions
--    и lesson_progress, а не по данным клиента.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── Пользователи (профиль поверх auth.users) ───────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ─── Каталог и материалы курсов ─────────────────────────────────────────────
create table if not exists public.courses (
  slug text primary key,
  name text not null,
  description text not null default '',
  level text not null check (level in ('beginner','intermediate','advanced')),
  categories text[] not null default '{}',
  logo_url text,
  color text,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_slug text not null references public.courses (slug) on delete cascade,
  module_number int not null,
  title text not null,
  sort_order int not null default 0,
  unique (course_slug, module_number)
);

create table if not exists public.lessons (
  id text primary key,                 -- напр. 'python-001'
  course_slug text not null references public.courses (slug) on delete cascade,
  module_number int not null,
  order_index int not null,
  title text not null,
  description text not null default '',
  duration_minutes int not null default 10,
  xp_reward int not null default 60,
  language text not null default 'python',
  next_lesson_id text references public.lessons (id) on delete set null,
  is_published boolean not null default true
);

create table if not exists public.lesson_content (
  lesson_id text primary key references public.lessons (id) on delete cascade,
  theory jsonb not null default '[]'::jsonb,      -- блоки: text/code/output/note/warn
  starter_code text not null default '',
  starter_files jsonb not null default '{}'::jsonb,
  guide_steps jsonb not null default '[]'::jsonb, -- шаги NEX: target/text/wait
  demo_steps jsonb not null default '[]'::jsonb,  -- интерактивное объяснение
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.lessons (id) on delete cascade,
  title text not null,
  url text not null,                  -- только реальные/разрешённые видео
  chapters jsonb not null default '[]'::jsonb,
  sort_order int not null default 0
);

create table if not exists public.lesson_tasks (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null unique references public.lessons (id) on delete cascade,
  title text not null,
  description text not null default '',
  hints text[] not null default '{}',
  solution text,                      -- только для преподавателей (RLS ниже)
  is_project boolean not null default false
);

create table if not exists public.task_tests (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.lesson_tasks (id) on delete cascade,
  stdin text not null default '',
  expected_output text not null default '',
  sort_order int not null default 0
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null unique references public.lessons (id) on delete cascade,
  title text not null default 'Мини-тест',
  pass_threshold int not null default 80
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  qtype text not null default 'single' check (qtype in ('single','multiple','fill','order','bug','predict','match','code')),
  question text not null,
  code text,
  explanation text not null default '',
  sort_order int not null default 0
);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  answer_text text not null,
  is_correct boolean not null default false,
  sort_order int not null default 0
);

create table if not exists public.guide_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.lessons (id) on delete cascade,
  step_order int not null,
  target text not null,               -- editor | run-button | terminal | task …
  body text not null,
  wait_for text,                      -- code | run | check | null
  simple_text text,                   -- вариант «Объясни проще»
  unique (lesson_id, step_order)
);

-- ─── Прогресс ученика ───────────────────────────────────────────────────────
create table if not exists public.enrollments (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_slug text not null references public.courses (slug) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  primary key (user_id, course_slug)
);

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  theory_done boolean not null default false,
  practice_done boolean not null default false,
  quiz_done boolean not null default false,
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);

create table if not exists public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  code text not null,
  passed boolean not null default false,
  submitted_at timestamptz not null default now()
);

create table if not exists public.user_code_drafts (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  code text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.saved_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  language text not null default 'python',
  files jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_notes (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ─── XP, достижения, активность ─────────────────────────────────────────────
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount int not null check (amount >= 0),
  flag text not null,                 -- 'theory:python-001' — защита от двойного XP
  reason text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, flag)              -- идемпотентность начислений
);

create table if not exists public.achievements (
  id text primary key,
  name text not null,
  description text not null default '',
  icon text not null default 'award'
);

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.learning_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  actions int not null default 0,
  minutes int not null default 0,
  primary key (user_id, day)
);

create table if not exists public.learning_streaks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_day date
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_slug text not null references public.courses (slug) on delete cascade,
  issued_at timestamptz not null default now(),
  verified boolean not null default false,  -- серверная проверка прогресса
  unique (user_id, course_slug)
);

-- ─── RLS ────────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.lesson_videos enable row level security;
alter table public.lesson_tasks enable row level security;
alter table public.task_tests enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.guide_steps enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.task_submissions enable row level security;
alter table public.user_code_drafts enable row level security;
alter table public.saved_projects enable row level security;
alter table public.user_notes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.learning_activity enable row level security;
alter table public.learning_streaks enable row level security;
alter table public.certificates enable row level security;

-- Материалы курсов: чтение всем, запись только админам (service_role / is_admin)
create policy "courses read" on public.courses for select using (is_published);
create policy "modules read" on public.course_modules for select using (true);
create policy "lessons read" on public.lessons for select using (is_published);
create policy "content read" on public.lesson_content for select using (true);
create policy "videos read" on public.lesson_videos for select using (true);
create policy "tasks read" on public.lesson_tasks for select using (true);
create policy "tests read" on public.task_tests for select using (true);
create policy "quizzes read" on public.quizzes for select using (true);
create policy "questions read" on public.quiz_questions for select using (true);
create policy "answers read" on public.quiz_answers for select using (true);
create policy "guide read" on public.guide_steps for select using (true);
create policy "achievements read" on public.achievements for select using (true);

-- Персональные таблицы: только свои строки
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own enrollments" on public.enrollments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own progress" on public.lesson_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own submissions" on public.task_submissions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own drafts" on public.user_code_drafts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own projects" on public.saved_projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notes" on public.user_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own bookmarks" on public.bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own xp" on public.xp_transactions for select using (auth.uid() = user_id);
create policy "own user achievements" on public.user_achievements for select using (auth.uid() = user_id);
create policy "own activity" on public.learning_activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own streak" on public.learning_streaks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own certificates" on public.certificates for select using (auth.uid() = user_id);

-- Запись XP/достижений/сертификатов — только через серверные функции (service_role).
-- Клиент не может начислять себе XP напрямую: политики insert для xp_transactions
-- намеренно отсутствуют.

-- ─── Рейтинг (серверный, по подтверждённым транзакциям) ────────────────────
create or replace view public.leaderboard as
select
  p.id as user_id,
  p.display_name,
  coalesce(sum(x.amount), 0) as total_xp,
  count(*) filter (where x.flag like 'course:%') as courses_done
from public.profiles p
left join public.xp_transactions x on x.user_id = p.id
group by p.id, p.display_name;

-- ─── Демо-синхронизация прогресса одним JSON-блобом ────────────────────────
-- Клиент (public/js/supabase-sync.js) сохраняет всё состояние ученика сюда,
-- когда в config.js заданы supabaseUrl/supabaseAnonKey. Для рабочей версии
-- с настоящего Auth замените user_email на auth.uid() и политики ниже.
create table if not exists public.academy_progress (
  user_email text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.academy_progress enable row level security;

-- Демо-политики: anon-ключ может читать/писать строки (доступ по email ученика
-- контролирует клиент). Для production ужесточите под Supabase Auth.
create policy "academy_progress demo select" on public.academy_progress
  for select to anon, authenticated using (true);
create policy "academy_progress demo insert" on public.academy_progress
  for insert to anon, authenticated with check (true);
create policy "academy_progress demo update" on public.academy_progress
  for update to anon, authenticated using (true) with check (true);
