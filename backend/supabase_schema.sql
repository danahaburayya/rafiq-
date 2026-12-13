-- Rafiq production-backend starting schema for Supabase/PostgreSQL.
-- Apply only after reviewing the privacy, retention, consent and safety requirements.
-- Every user-owned row is isolated with Row Level Security.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  university text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- App weekday convention: 0=Monday, 1=Tuesday, ... 6=Sunday.
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, weekday smallint not null check (weekday between 0 and 6),
  start_time time not null, end_time time not null check (end_time > start_time), location text,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, course text, task_type text not null default 'Assignment', due_date date,
  priority text not null default 'Medium' check (priority in ('Low','Medium','High')),
  estimated_minutes integer not null default 90 check (estimated_minutes between 30 and 2000),
  is_done boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.availability_windows (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), start_time time not null, end_time time not null check (end_time > start_time)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null, title text not null, session_date date not null,
  start_time time not null, end_time time not null check (end_time > start_time),
  status text not null default 'planned' check (status in ('planned','completed','cancelled')),
  created_at timestamptz not null default now()
);

-- Sensitive wellbeing data: keep separate from general profile/academic tables.
create table if not exists public.mood_entries (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  mood_label text not null check (mood_label in ('Great','Okay','Meh','Low','Tough')),
  recorded_at timestamptz not null default now()
);

create table if not exists public.assessment_results (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  instrument text not null check (instrument in ('WHO-5','PHQ-9','PSS-10')),
  score numeric not null, score_max numeric not null, completed_at timestamptz not null default now(),
  interpretation_version text not null, safety_follow_up_required boolean not null default false
);

create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  body text not null, created_at timestamptz not null default now()
);

create table if not exists public.saved_activities (
  user_id uuid not null references auth.users(id) on delete cascade, activity_id text not null,
  saved_at timestamptz not null default now(), primary key(user_id,activity_id)
);

create table if not exists public.activity_completions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  activity_id text not null, completed_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.tasks enable row level security;
alter table public.availability_windows enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mood_entries enable row level security;
alter table public.assessment_results enable row level security;
alter table public.reflections enable row level security;
alter table public.saved_activities enable row level security;
alter table public.activity_completions enable row level security;

-- Users may access only their own rows. Service-role access must remain server-side.
do $$
declare t text;
begin
  foreach t in array array['profiles','courses','tasks','availability_windows','study_sessions','mood_entries','assessment_results','reflections','saved_activities','activity_completions'] loop
    execute format('drop policy if exists owner_all on public.%I',t);
    execute format('create policy owner_all on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',t);
  end loop;
end $$;

create index if not exists tasks_user_due_idx on public.tasks(user_id,due_date);
create index if not exists sessions_user_date_idx on public.study_sessions(user_id,session_date,start_time);
create index if not exists mood_user_recorded_idx on public.mood_entries(user_id,recorded_at desc);
create index if not exists assessments_user_completed_idx on public.assessment_results(user_id,completed_at desc);
