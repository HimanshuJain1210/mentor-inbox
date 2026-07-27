-- ============================================================
-- ADD-ON: Session booking (15-min slots)
-- Run in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

-- Each row is ONE 15-minute slot a teacher has opened.
-- When a student books, student_id/student_name/note/booked_at fill in.
create table if not exists slots (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  starts_at timestamptz not null,          -- slot start (UTC)
  student_id uuid references auth.users(id) on delete set null,
  student_name text,
  note text,
  booked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (teacher_id, starts_at)           -- no duplicate slot at same time
);

create index if not exists slots_teacher_time on slots (teacher_id, starts_at);

alter table slots enable row level security;

-- ---------- READ ----------
-- Teacher sees their own slots. A student sees slots belonging to THEIR teacher.
drop policy if exists "read own or my teacher slots" on slots;
create policy "read own or my teacher slots" on slots
  for select using (
    teacher_id = auth.uid()
    or teacher_id = my_teacher_id()
  );

-- ---------- TEACHER opens/removes slots ----------
drop policy if exists "teacher inserts own slots" on slots;
create policy "teacher inserts own slots" on slots
  for insert with check (teacher_id = auth.uid());

drop policy if exists "teacher deletes own slots" on slots;
create policy "teacher deletes own slots" on slots
  for delete using (teacher_id = auth.uid());

-- ---------- UPDATE (booking / cancelling) ----------
-- A student may book a slot of THEIR teacher that is currently free,
-- and may cancel a slot THEY booked. The teacher may update their own slots.
-- Note: RLS can't compare OLD vs NEW columns, so the app enforces the
-- "only set yourself, only when free" logic; this policy gates WHO can touch a row.
drop policy if exists "update slot: teacher or my-teacher student" on slots;
create policy "update slot: teacher or my-teacher student" on slots
  for update using (
    teacher_id = auth.uid()                 -- the teacher
    or teacher_id = my_teacher_id()         -- a student of this teacher
  ) with check (
    teacher_id = auth.uid()
    or teacher_id = my_teacher_id()
  );

-- A safety trigger: a student booking can only claim a FREE slot, and can
-- only put THEIR OWN id on it. Cancelling only allowed by the booker.
create or replace function enforce_slot_rules()
returns trigger language plpgsql security definer as $$
declare
  caller uuid := auth.uid();
  is_the_teacher boolean := (OLD.teacher_id = caller);
begin
  if is_the_teacher then
    return NEW; -- teacher can do anything to their own slot
  end if;

  -- Booking: slot was free, now being claimed.
  if OLD.student_id is null and NEW.student_id is not null then
    if NEW.student_id <> caller then
      raise exception 'You can only book for yourself.';
    end if;
    return NEW;
  end if;

  -- Cancelling: slot was booked by caller, now being released.
  if OLD.student_id is not null and NEW.student_id is null then
    if OLD.student_id <> caller then
      raise exception 'You can only cancel your own booking.';
    end if;
    return NEW;
  end if;

  raise exception 'Not allowed.';
end;
$$;

drop trigger if exists slot_rules on slots;
create trigger slot_rules
  before update on slots
  for each row
  when (OLD.student_id is distinct from NEW.student_id)
  execute function enforce_slot_rules();
