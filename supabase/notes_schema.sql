-- ============================================================
-- ADD-ON: Teacher's notes + manually-added students
-- Run in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

-- Manually-added students (no login account). Teacher owns them.
create table if not exists manual_students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  batch text not null,
  created_at timestamptz not null default now()
);

alter table manual_students enable row level security;

drop policy if exists "teacher manages own manual students" on manual_students;
create policy "teacher manages own manual students" on manual_students
  for all using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

-- Notes. student_id references EITHER an app user or a manual student.
-- We don't FK it (since it can point to two tables); we store a kind flag.
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null,               -- app user id OR manual_students.id
  student_kind text not null default 'app' check (student_kind in ('app', 'manual')),
  student_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists notes_teacher_student on notes (teacher_id, student_id, created_at desc);

alter table notes enable row level security;

drop policy if exists "teacher reads own notes" on notes;
create policy "teacher reads own notes" on notes
  for select using (teacher_id = auth.uid());

drop policy if exists "teacher writes own notes" on notes;
create policy "teacher writes own notes" on notes
  for insert with check (teacher_id = auth.uid());

drop policy if exists "teacher updates own notes" on notes;
create policy "teacher updates own notes" on notes
  for update using (teacher_id = auth.uid());

drop policy if exists "teacher deletes own notes" on notes;
create policy "teacher deletes own notes" on notes
  for delete using (teacher_id = auth.uid());
