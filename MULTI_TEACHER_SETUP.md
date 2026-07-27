# Upgrade: Multiple teachers, fully siloed

Each student now belongs to **one teacher**. Teachers only ever see their own students' issues, reports, and threads. No teacher (and no admin) sees across.

**How linking works:** each teacher has a **join code**. Students enter it once at signup and are permanently tied to that teacher.

---

## ⚠️ Important: this changes the database

The `issues` table now has a `teacher_id`, and the role is `teacher` (not `mentor`). If you already have real student data you care about, read the "Existing data" note at the bottom first. If this is still a test deployment, easiest is to start clean.

---

## Step 1 — Update the database

Supabase → **SQL Editor** → **New query** → paste the whole new `supabase/schema.sql` → **Run**.

> If you get errors about existing tables/policies, and you don't need the old test data:
> run `drop table if exists messages, issues, push_subscriptions, profiles cascade;` first, then run `schema.sql`. **This deletes all existing data — only do it on a test deployment.**

## Step 2 — Upload the changed code to GitHub

Overwrite these (or re-upload the whole unzipped folder):
- `supabase/schema.sql`
- `app/student/page.js` (join-code signup)
- `app/mentor/page.js` (role = teacher)
- `app/page.js` (routing)
- `app/api/suggest-replies/route.js`
- `app/api/batch-report/route.js`
- `app/globals.css` (bubble class)
- `supabase/functions/send-push/index.ts` (routes push to the one teacher)

Commit → Vercel redeploys.

> If push is already deployed: re-paste the updated `send-push` function code in Supabase → Edge Functions → send-push → Deploy. If you haven't set up push yet, ignore.

## Step 3 — Create each teacher account

For **every** teacher (physics, chemistry, etc.):

1. Have that teacher open the live site and **sign in once** with their email + password. (This creates their profile row.)
2. You run this in Supabase SQL Editor, choosing a unique join code:

   ```sql
   update profiles
     set role = 'teacher', join_code = 'PHYSICS-2027'
     where id = (select id from auth.users where email = 'physics.teacher@example.com');
   ```

   Repeat for each teacher with a different code:
   ```sql
   update profiles
     set role = 'teacher', join_code = 'CHEM-ALPHA'
     where id = (select id from auth.users where email = 'chem.teacher@example.com');
   ```

3. Give each teacher their code. Codes must be unique; pick anything memorable.

## Step 4 — Students join their teacher

A student signs in → at one-time setup they enter name, batch, and the **teacher code** their teacher gave them → they're linked. From then on, every issue they raise goes only to that teacher.

---

## How the siloing is enforced

At the database, not just the screen. The RLS rules mean:
- A teacher can read issues **only** where `teacher_id = their own id`.
- A student can read **only** their own issues.
- The AI report and reply suggestions run through the same rules — a teacher's report can only ever include their own students.

Even with the anon key, one teacher literally cannot query another teacher's data.

---

## Existing data note

If you already had students on the old single-mentor version:
- The old `issues` rows have no `teacher_id`, so they won't show up under any teacher.
- To migrate them to a teacher, run (with that teacher's id):
  ```sql
  update issues set teacher_id = '<teacher-uuid>' where teacher_id is null;
  update profiles set teacher_id = '<teacher-uuid>' where role = 'student' and teacher_id is null;
  ```
- Get the teacher-uuid from: `select id from auth.users where email = 'teacher@example.com';`

If it was only test data, the clean-slate drop in Step 1 is simpler.
