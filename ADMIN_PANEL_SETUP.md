# Teacher Admin Panel — no more SQL

You now have a screen to create teachers with clicks. No SQL for adding teachers.

## One-time setup (2 env vars)

Vercel → your project → **Settings** → **Environment Variables** → add two:

| Name | Value |
|------|-------|
| `ADMIN_SECRET` | any long password only you know (e.g. `himanshu-boss-9284`) |
| `SUPABASE_SERVICE_ROLE_KEY` | from Supabase → **Project Settings** → **API** → **service_role** key (the secret one) |

Then **Redeploy** (Deployments → ⋯ → Redeploy).

> The service_role key is powerful — it's only ever used server-side here, never sent to browsers. Don't paste it anywhere public.

## Using it

1. Go to `https://YOUR-APP.vercel.app/admin`
2. Enter your `ADMIN_SECRET` → **Unlock**
3. **Add a teacher:** type their name, email, a password, and a join code (tap **Suggest** for an auto code) → **Create teacher**
4. Give the teacher their **email + password** (to log in) and their **code** (nothing — the code is for students)
5. Give students the **code** → they type it at signup

The list shows every teacher, their code, and how many students joined. **Copy code** copies it to share.

## What each person gets

- **Teacher:** logs in with the email + password you set → sees only their students.
- **Student:** signs up → enters name, batch, and the teacher's **code** → tied to that teacher.

That's it. You never touch SQL to add a teacher again.

---

Note: you still run `schema.sql` once (the database setup). This admin panel replaces only the "create each teacher" SQL step.
