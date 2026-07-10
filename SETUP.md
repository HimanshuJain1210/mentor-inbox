# Mentor Inbox — Setup (GUI only, no terminal)

Total time: ~20 min. You need: a Supabase account, a GitHub account, a Vercel account.

---

## 1. Create the Supabase project

1. Go to supabase.com → **New project**. Name it `mentor-inbox`. Pick a region near you (Mumbai/Singapore). Set a DB password (save it somewhere).
2. Wait for it to finish provisioning (~2 min).

## 2. Create the tables + security rules

1. Left sidebar → **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this project, copy the whole thing, paste it in.
3. Click **Run**. You should see "Success. No rows returned."

This creates 3 tables (profiles, issues, messages) and the Row Level Security rules that keep each student's messages private.

## 3. Turn off email confirmation friction (optional but smoother)

1. Left sidebar → **Authentication** → **Providers** → **Email**.
2. Make sure **Enable Email provider** is on. Magic links work by default.
3. (Optional) Under **Authentication → URL Configuration**, you'll add your Vercel URL after step 6.

## 4. Get your keys

1. Left sidebar → **Project Settings** (gear) → **API**.
2. Copy two values — you'll paste them into Vercel in step 6:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 5. Put the code on GitHub

1. github.com → **New repository** → name it `mentor-inbox` → **Create**.
2. On the repo page → **uploading an existing file**.
3. Drag in **all files and folders** from this project (app/, lib/, supabase/, package.json, next.config.js, vercel.json, etc.). **Do not upload `.env.local`** (it doesn't exist yet, and never should go here).
4. **Commit changes.**

## 6. Deploy on Vercel

1. vercel.com → **Add New → Project** → **Import** your `mentor-inbox` repo.
2. Before clicking Deploy, expand **Environment Variables** and add:
   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | (from step 4) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | (from step 4) |
   | `CRON_SECRET` | any random string, e.g. `keepalive-9f2k` |
3. Click **Deploy**. Wait ~1 min. You get a URL like `mentor-inbox-xyz.vercel.app`.

## 7. Point Supabase back at your live URL

1. Supabase → **Authentication → URL Configuration**.
2. Set **Site URL** to your Vercel URL (`https://mentor-inbox-xyz.vercel.app`).
3. Under **Redirect URLs**, add the same URL. Save.

(This makes the magic-link email send people back to your live site instead of localhost.)

## 8. Make yourself the mentor

1. Open your live URL. Sign in with **your own email**. Click the magic link.
2. It'll ask for name + batch — put anything (you'll be switched to mentor next).
3. Go back to Supabase → **SQL Editor** → **New query** → run this with your email:

   ```sql
   update profiles set role = 'mentor'
   where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
   ```
4. Refresh the site. You now land on the **mentor view** — every student's issues, filterable by batch and student.

## 9. Give students the link

Just send them the Vercel URL. They sign in with their email, set name + batch once, and start raising issues. Each student sees only their own threads. You see everyone's.

---

## Keep-alive (already built in)

`vercel.json` runs `/api/ping` once a day, which touches the database so Supabase's free tier never pauses from inactivity. Nothing to configure — it activates on deploy.

> Note: Vercel's Hobby plan runs cron **once per day** (the schedule is fixed to daily regardless of what you set). That's exactly what we need here.

---

## How privacy is enforced

It's not just UI — it's the database. Row Level Security means even if someone got your anon key and hit the API directly:
- A student can `select` **only** issues where `student_id = their own id`.
- A student can read messages **only** inside issues they own.
- Only a row with `role = 'mentor'` can read across all students.

The isolation lives in `supabase/schema.sql`, not in the React code, so it can't be bypassed from the browser.
