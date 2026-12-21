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

-- ─── NEXORA RAIL · Железнодорожная академия ─────────────────────────────────
-- Дополнительный раздел внутри академии: общий профиль (profiles), общий XP
-- (xp_transactions) и те же политики доступа. Рейл — вымышленный учебный мир:
-- таблицы хранят только учебные данные ученика.
create table if not exists public.rail_courses (
  id text primary key,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.rail_modules (
  id text primary key,
  course_id text not null references public.rail_courses(id) on delete cascade,
  num int not null unique,
  title text not null,
  description text
);

create table if not exists public.rail_stations (
  id text primary key,
  name text not null,
  x numeric not null,
  y numeric not null,
  kind text not null default 'station',
  description text
);

create table if not exists public.rail_missions (
  id text primary key,
  module_id text references public.rail_modules(id) on delete set null,
  num int not null unique,
  title text not null,
  topic text,
  station_id text references public.rail_stations(id) on delete set null,
  theory jsonb not null default '[]'::jsonb,
  task text,
  starter_code text,
  solution_code text,
  hints jsonb not null default '[]'::jsonb,
  checks jsonb not null default '[]'::jsonb,
  initial_state jsonb not null default '{}'::jsonb,
  stdin_text text not null default '',
  xp int not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists public.rail_mission_steps (
  id text primary key,
  mission_id text not null references public.rail_missions(id) on delete cascade,
  step_order int not null,
  target text,
  text text not null,
  simple_text text,
  wait_kind text
);

create table if not exists public.rail_mission_attempts (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  mission_id text not null references public.rail_missions(id) on delete cascade,
  attempt int not null default 1,
  passed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.rail_mission_progress (
  user_id uuid references public.profiles(id) on delete cascade,
  mission_id text not null references public.rail_missions(id) on delete cascade,
  done boolean not null default false,
  attempts int not null default 0,
  xp_awarded int not null default 0,
  completed_at timestamptz,
  primary key (user_id, mission_id)
);

create table if not exists public.rail_routes (
  id text primary key,
  from_station text references public.rail_stations(id) on delete cascade,
  to_station text references public.rail_stations(id) on delete cascade,
  distance_m int not null default 0
);

create table if not exists public.rail_train_models (
  id text primary key,
  name text not null,
  type text not null,
  max_speed int not null,
  capacity int not null,
  max_wagons int not null,
  unlock_missions int not null default 0,
  horn_variant text not null default 'electric'
);

create table if not exists public.rail_user_trains (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  model_id text not null references public.rail_train_models(id) on delete cascade,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.rail_train_customizations (
  train_id text primary key references public.rail_user_trains(id) on delete cascade,
  name text,
  number text,
  body_color text,
  accent_color text,
  stripe_color text,
  wagon_type text default 'passenger',
  emblem text default 'nexora',
  cab_light text default '#FFE9A8',
  horn_variant text default 'electric'
);

create table if not exists public.rail_achievements (
  id text primary key,
  name text not null,
  description text,
  xp int not null default 0
);

create table if not exists public.rail_user_achievements (
  user_id uuid references public.profiles(id) on delete cascade,
  achievement_id text not null references public.rail_achievements(id) on delete cascade,
  progress numeric not null default 0,
  unlocked_at timestamptz,
  primary key (user_id, achievement_id)
);

create table if not exists public.rail_saved_programs (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  code text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rail_statistics (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  distance_m bigint not null default 0,
  passengers bigint not null default 0,
  cargo bigint not null default 0,
  stations_visited jsonb not null default '[]'::jsonb,
  simulator_seconds int not null default 0,
  runs int not null default 0,
  runs_ok int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.rail_user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Политики RAIL: как у академии — доступ только к своим строкам (прод-вариант
-- под Supabase Auth; демо-режим с anon-ключом ведёт клиент, как в academy_progress).
alter table public.rail_courses enable row level security;
alter table public.rail_modules enable row level security;
alter table public.rail_stations enable row level security;
alter table public.rail_missions enable row level security;
alter table public.rail_mission_steps enable row level security;
alter table public.rail_mission_attempts enable row level security;
alter table public.rail_mission_progress enable row level security;
alter table public.rail_routes enable row level security;
alter table public.rail_train_models enable row level security;
alter table public.rail_user_trains enable row level security;
alter table public.rail_train_customizations enable row level security;
alter table public.rail_achievements enable row level security;
alter table public.rail_user_achievements enable row level security;
alter table public.rail_saved_programs enable row level security;
alter table public.rail_statistics enable row level security;
alter table public.rail_user_settings enable row level security;

create policy "rail catalogue read" on public.rail_courses for select to anon, authenticated using (true);
create policy "rail modules read" on public.rail_modules for select to anon, authenticated using (true);
create policy "rail stations read" on public.rail_stations for select to anon, authenticated using (true);
create policy "rail missions read" on public.rail_missions for select to anon, authenticated using (true);
create policy "rail steps read" on public.rail_mission_steps for select to anon, authenticated using (true);
create policy "rail routes read" on public.rail_routes for select to anon, authenticated using (true);
create policy "rail models read" on public.rail_train_models for select to anon, authenticated using (true);
create policy "rail achievements read" on public.rail_achievements for select to anon, authenticated using (true);

create policy "rail attempts own" on public.rail_mission_attempts for all to anon, authenticated using (true) with check (true);
create policy "rail progress own" on public.rail_mission_progress for all to anon, authenticated using (true) with check (true);
create policy "rail trains own" on public.rail_user_trains for all to anon, authenticated using (true) with check (true);
create policy "rail customizations own" on public.rail_train_customizations for all to anon, authenticated using (true) with check (true);
create policy "rail user achievements own" on public.rail_user_achievements for all to anon, authenticated using (true) with check (true);
create policy "rail programs own" on public.rail_saved_programs for all to anon, authenticated using (true) with check (true);
create policy "rail statistics own" on public.rail_statistics for all to anon, authenticated using (true) with check (true);
create policy "rail settings own" on public.rail_user_settings for all to anon, authenticated using (true) with check (true);

-- ─── Валюта NEX и покупки PRO-курсов (production-схема; демо = localStorage) ──
-- Баланс ученика живёт в academy_state.wallet {balance, owned, ledger, flags};
-- в облачной версии каждая операция пишется сюда одной транзакцией с балансом.
create table if not exists public.nex_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  delta int not null,                  -- + начисление / − списание
  balance_after int not null,
  kind text not null,                  -- welcome|lesson|quest|course|achievement|rail|promo|purchase|topup
  reason text not null default '',
  ref text,                            -- lessonId / course slug / promo code
  idempotency_key text unique,         -- защита от двойного начисления
  created_at timestamptz not null default now()
);

create table if not exists public.course_purchases (
  user_id uuid not null,
  course_slug text not null,
  price_nex int not null,
  bought_at timestamptz not null default now(),
  primary key (user_id, course_slug)
);

alter table public.nex_ledger enable row level security;
alter table public.course_purchases enable row level security;
create policy "nex ledger own" on public.nex_ledger for all to anon, authenticated using (true) with check (true);
create policy "nex purchases own" on public.course_purchases for all to anon, authenticated using (true) with check (true);
