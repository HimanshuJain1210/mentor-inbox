-- ============================================================
-- MENTOR INBOX — Supabase schema + Row Level Security
-- Run this whole file in: Supabase Dashboard > SQL Editor > New query
-- ============================================================

-- 1. PROFILES: one row per user, marks who is the mentor
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  batch text,
  role text not null default 'student' check (role in ('student', 'mentor')),
  created_at timestamptz not null default now()
);

-- 2. ISSUES: one thread per issue, owned by a student
create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  batch text not null,
  title text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. MESSAGES: replies within an issue thread (student or mentor)
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references issues(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('student', 'mentor')),
  body text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Helper: is the current user the mentor?
-- ============================================================
create or replace function is_mentor()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'mentor'
  );
$$;

-- ============================================================
-- Enable RLS
-- ============================================================
alter table profiles enable row level security;
alter table issues   enable row level security;
alter table messages enable row level security;

-- ---------- PROFILES policies ----------
-- Each user reads their own profile; mentor reads all.
drop policy if exists "read own or mentor reads all" on profiles;
create policy "read own or mentor reads all" on profiles
  for select using (id = auth.uid() or is_mentor());

-- Each user creates their own profile row on first login.
drop policy if exists "insert own profile" on profiles;
create policy "insert own profile" on profiles
  for insert with check (id = auth.uid());

-- Each user updates their own profile.
drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles
  for update using (id = auth.uid());

-- ---------- ISSUES policies ----------
-- Student sees only their own issues; mentor sees all.
drop policy if exists "read own issues or mentor all" on issues;
create policy "read own issues or mentor all" on issues
  for select using (student_id = auth.uid() or is_mentor());

-- Student creates issues only as themselves.
drop policy if exists "student creates own issue" on issues;
create policy "student creates own issue" on issues
  for insert with check (student_id = auth.uid());

-- Student can update own issue; mentor can update any (e.g. mark resolved).
drop policy if exists "update own issue or mentor" on issues;
create policy "update own issue or mentor" on issues
  for update using (student_id = auth.uid() or is_mentor());

-- ---------- MESSAGES policies ----------
-- You can read a message only if you can read its parent issue.
drop policy if exists "read messages of visible issues" on messages;
create policy "read messages of visible issues" on messages
  for select using (
    exists (
      select 1 from issues i
      where i.id = messages.issue_id
        and (i.student_id = auth.uid() or is_mentor())
    )
  );

-- You can post a message to an issue you can see, as yourself.
drop policy if exists "post message to visible issue" on messages;
create policy "post message to visible issue" on messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from issues i
      where i.id = messages.issue_id
        and (i.student_id = auth.uid() or is_mentor())
    )
  );

-- ============================================================
-- AFTER RUNNING: promote yourself to mentor.
-- 1. Log into the app once with YOUR email (creates your profile).
-- 2. Come back here and run (replace with your email):
--
--   update profiles set role = 'mentor'
--   where id = (select id from auth.users where email = 'you@example.com');
-- ============================================================
