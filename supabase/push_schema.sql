-- ============================================================
-- ADD-ON: Web Push subscriptions
-- Run this in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table push_subscriptions enable row level security;

-- A user manages only their own subscriptions.
drop policy if exists "manage own subscriptions" on push_subscriptions;
create policy "manage own subscriptions" on push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- The Edge Function (service role) needs to read all subscriptions to send pushes.
-- Service role bypasses RLS, so no extra policy needed for it.
