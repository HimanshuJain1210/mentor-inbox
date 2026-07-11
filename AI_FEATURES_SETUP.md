# Adding: AI helper (mentor-only) + student Learn section

Three new things:
1. **Student "Learn & Grow" tab** — daily quote, study techniques, motivational stories. Students read only; no AI touches this.
2. **AI reply suggestions** (mentor only) — 3 editable draft replies inside any thread.
3. **AI batch report** (mentor only) — summarises issues by batch, on-screen + downloadable.

The AI runs on **Groq**, server-side. Your Groq key never reaches students' browsers.

---

## Files to upload to GitHub (overwrite when asked)

New:
- `lib/content.js` (student content — edit anytime to change quotes/stories/techniques)
- `components/StudentContent.js`
- `app/api/suggest-replies/route.js`
- `app/api/batch-report/route.js`

Changed:
- `app/student/page.js` (adds the Learn tab)
- `app/mentor/page.js` (adds AI suggestions + report)
- `.env.local.example`

Commit → Vercel redeploys.

---

## One setup step: get a free Groq key

1. Go to **console.groq.com** → sign in (free).
2. **API Keys** → **Create API Key** → copy it (starts with `gsk_...`).
3. Vercel → your project → **Settings** → **Environment Variables** → add:
   | Name | Value |
   |------|-------|
   | `GROQ_API_KEY` | your `gsk_...` key |
4. **Redeploy** (Deployments → ⋯ → Redeploy) so the key loads.

That's it. No other config.

---

## How you use it

**Reply suggestions:** open any student's issue → tap **✨ Suggest replies** → 3 options appear → tap one → it fills the reply box → edit freely → Send. The student only ever sees what you actually send.

**Batch report:** on your main dashboard, set the **Batch** filter (or leave "all") → tap **📊 AI report** → a summary appears (themes, who needs attention, suggested actions) → **Download** saves it as a text file.

---

## Editing the student content

Everything students read lives in `lib/content.js`:
- `studyTechniques` — add/edit/remove techniques
- `stories` — add/edit/remove stories
- `quotes` — the daily rotation (one shows per day, same for everyone, auto-changes at midnight)

Edit the file, re-upload to GitHub, Vercel redeploys. No AI, no database — just content you control.

---

## Cost note

Groq's free tier is generous and fast. Reply suggestions and reports are small requests — you're very unlikely to hit limits with a mentor-sized group. If Groq ever rate-limits during heavy use, the app shows a friendly error and you just type your reply manually; nothing breaks.

## Privacy note

Both AI routes check that the caller is **you (the mentor)** before running — a student's login cannot call them. The AI only ever sees issue text you already have access to. Students never interact with the AI.
