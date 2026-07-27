# Adding: Session booking (15-minute slots)

Students book 15-min sessions — but only in slots the teacher opens. You get notified when a student books.

## The rules (built in)
- Allowed times: Mon/Tue/Thu/Fri **11 AM–3 PM**, Sat **3–5 PM**, Sun **3–4 PM**. Wednesday: none.
- Teacher opens slots (nothing is open by default).
- One student per slot, first-come-first-served.
- Students add a note when booking.
- Students can cancel up to **2 hours** before (change `CANCEL_CUTOFF_HOURS` in `lib/slots.js` to adjust).
- Other students see a booked slot as "taken" but not who booked it.

## Step 1 — Database
Supabase → **SQL Editor** → **New query** → paste `supabase/slots_schema.sql` → **Run**.
(Run the main `schema.sql` first if you haven't — this builds on it.)

## Step 2 — Upload code to GitHub
New files:
- `lib/slots.js`
- `components/TeacherSlots.js`
- `components/StudentBooking.js`
- `supabase/slots_schema.sql`

Changed:
- `app/student/page.js` (adds "Book a Session" tab)
- `app/mentor/page.js` (adds "Session Slots" tab)
- `supabase/functions/send-push/index.ts` (notifies teacher on booking)

Commit → Vercel redeploys.

## Step 3 — Update push (only if push is already set up)
1. Supabase → **Edge Functions** → `send-push` → paste the updated code → **Deploy**.
2. Add a second webhook so bookings notify you:
   - Supabase → **Integrations** → **Database Webhooks** → **Create**
   - Name: `on-slot-booked`
   - Table: `slots`
   - Events: **Update** only
   - Type: **Supabase Edge Functions** → `send-push`
   - Create

(If you use the direct-trigger SQL method instead of the webhook UI, tell me and I'll give you the slot version.)

## How it's used

**Teacher** → **Session Slots** tab:
- Each upcoming day shows its allowed times as buttons.
- Tap a time to open it (turns solid). Tap again to close it.
- "Open all" opens the whole day. Booked slots show a 🔒 with the student's name + note below.

**Student** → **Book a Session** tab:
- Sees only the slots their teacher opened.
- Taps a free slot → adds a note → books.
- Their booking shows at the top with a Cancel button (until 2h before).
- Taken slots appear greyed as "taken" (no name shown).

## Privacy
Same database-level isolation as everything else: a student sees only their own teacher's slots, and can only book/cancel as themselves (enforced by a database trigger, not just the UI).
