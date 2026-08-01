# Notes + student reports (with manual students)

A private **Notes** tab for teachers. Write notes after a session, add students who aren't on the app, and generate a report of any student.

## What it does
- **Notes** are private to you. Students never see them.
- Pick a student → write a note → save.
- **Add student** button: create a student with just **name + batch** — for someone not on the app. Notes-only (no login, no issues/sessions).
- **Generate report** → your notes on that student, plus (for app students) their issue conversations, in one clean document you can read and **Download**.
- No AI — clean compilation of your own records.

## Deploy (3 things)
**1. Database:** Supabase → SQL Editor → paste `supabase/notes_schema.sql` → Run. (Creates both the notes and manual-students tables.)
**2. Code to GitHub:** new `components/TeacherNotes.js`, changed `app/mentor/page.js`, plus `supabase/notes_schema.sql`. Commit → Vercel redeploys.
**3. Nothing else** — no env vars, no functions.

## Two kinds of student in the picker
- **On the app** — students who signed up with your code. Full report (notes + conversations).
- **Added by me** — students you typed in manually. Notes-only report.

## Privacy
Notes and manual students are yours alone — enforced at the database. No student and no other teacher can read them.
