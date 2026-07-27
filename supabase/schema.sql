-- ============================================================
-- MENTOR INBOX — multi-teacher schema + Row Level Security
-- Each student belongs to ONE teacher. Teachers are fully siloed.
-- Run this whole file in: Supabase Dashboard > SQL Editor > New query
-- ============================================================

-- 1. PROFILES: one row per user.
--    role: 'student' or 'teacher'
--    teacher_id: for students, which teacher they belong to
--    join_code: for teachers, the code students enter to join them
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  batch text,
  role text not null default 'student' check (role in ('student', 'teacher')),
  teacher_id uuid references auth.users(id) on delete set null,
  join_code text unique,
  created_at timestamptz not null default now()
);

-- 2. ISSUES: owned by a student, and tagged with that student's teacher.
create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null,
  batch text not null,
  title text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. MESSAGES: replies within an issue thread.
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references issues(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('student', 'teacher')),
  body text not null,
  created_at timestamptz not null default now()
);

-- 4. PUSH SUBSCRIPTIONS (unchanged from before).
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Helpers
-- ============================================================

-- Am I a teacher?
create or replace function is_teacher()
returns boolean language sql security definer stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'teacher');
$$;

-- Which teacher does the current user belong to (for students)?
create or replace function my_teacher_id()
returns uuid language sql security definer stable as $$
  select teacher_id from profiles where id = auth.uid();
$$;

-- Resolve a join code to a teacher's id (used at signup).
-- SECURITY DEFINER so a student can look up a code without reading all profiles.
create or replace function teacher_for_code(code text)
returns uuid language sql security definer stable as $$
  select id from profiles where role = 'teacher' and join_code = code;
$$;

-- ============================================================
-- Enable RLS
-- ============================================================
alter table profiles enable row level security;
alter table issues   enable row level security;
alter table messages enable row level security;
alter table push_subscriptions enable row level security;

-- ---------- PROFILES ----------
-- You can read your own profile; a teacher can read the profiles of THEIR students.
drop policy if exists "read own or my students" on profiles;
create policy "read own or my students" on profiles
  for select using (
    id = auth.uid()
    or (is_teacher() and teacher_id = auth.uid())
  );

drop policy if exists "insert own profile" on profiles;
create policy "insert own profile" on profiles
  for insert with check (id = auth.uid());

drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles
  for update using (id = auth.uid());

-- ---------- ISSUES ----------
-- Student sees own issues; teacher sees issues where they are the teacher.
drop policy if exists "read own issues or my teacher" on issues;
create policy "read own issues or my teacher" on issues
  for select using (
    student_id = auth.uid()
    or teacher_id = auth.uid()
  );

-- Student creates issues as themselves, and MUST tag their real teacher.
drop policy if exists "student creates own issue" on issues;
create policy "student creates own issue" on issues
  for insert with check (
    student_id = auth.uid()
    and teacher_id = my_teacher_id()
  );

-- Student updates own issue; teacher updates issues assigned to them.
drop policy if exists "update own issue or my teacher" on issues;
create policy "update own issue or my teacher" on issues
  for update using (
    student_id = auth.uid()
    or teacher_id = auth.uid()
  );

-- ---------- MESSAGES ----------
-- Read a message only if you can see its parent issue (student owner or its teacher).
drop policy if exists "read messages of visible issues" on messages;
create policy "read messages of visible issues" on messages
  for select using (
    exists (
      select 1 from issues i
      where i.id = messages.issue_id
        and (i.student_id = auth.uid() or i.teacher_id = auth.uid())
    )
  );

-- Post a message to an issue you can see, as yourself.
drop policy if exists "post message to visible issue" on messages;
create policy "post message to visible issue" on messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from issues i
      where i.id = messages.issue_id
        and (i.student_id = auth.uid() or i.teacher_id = auth.uid())
    )
  );

-- ---------- PUSH SUBSCRIPTIONS ----------
drop policy if exists "manage own subscriptions" on push_subscriptions;
create policy "manage own subscriptions" on push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============================================================
-- AFTER RUNNING — create your teacher accounts.
-- For EACH teacher:
--   1. Have them log into the app once (creates their profile row).
--   2. Run this, setting their role + a unique join code you choose:
--
--      update profiles
--        set role = 'teacher', join_code = 'PHYSICS-2027'
--        where id = (select id from auth.users where email = 'physics.teacher@example.com');
--
--   3. Give that teacher their join code. Students enter it at signup
--      to be linked to that teacher.
--
-- Pick any codes you like (e.g. PHYSICS-2027, CHEM-ALPHA). They must be unique.
-- ============================================================
