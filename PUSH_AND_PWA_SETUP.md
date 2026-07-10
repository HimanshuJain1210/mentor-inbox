# Adding: polished UI + installable app (PWA) + push notifications

You already have the app live. This adds three things. The UI polish and PWA need **no config** — they work as soon as you upload the changed files. Push notifications need a one-time setup (Steps C–E).

Your VAPID keys (already generated for you — these identify your app to the push service):
- **Public key:** `BDPGmkLKAXsWU5uL9eGskG3CUFtgPf3hljC3nqZ90k3pXYf_PC4tN7Vh9pb4noD3PnK7IisMw5qLNGXkbbsN_NI`
- **Private key:** `PFTJS016JjhtYCSnrjAiUMdMYnriBuda8-qdHl8aYFw`  ← keep secret, only goes in Supabase

---

## A. Upload the changed/new files to GitHub

Re-upload (drag-drop, overwrite when asked) these:
- `app/globals.css` (polished design)
- `app/layout.js` (PWA wiring)
- `app/login/page.js` (unchanged if already password version)
- `app/student/page.js`, `app/mentor/page.js` (push toggle added)
- `lib/push.js` (new)
- `components/PushToggle.js` (new)
- `public/manifest.json`, `public/sw.js`, `public/icon-192.png`, `public/icon-512.png` (new)

Commit. Vercel redeploys automatically.

## B. Add the push public key to Vercel

Vercel → your project → **Settings** → **Environment Variables** → add:
| Name | Value |
|------|-------|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the **public** key above |

Then **Redeploy** (Deployments tab → ⋯ → Redeploy) so the new var is picked up.

**At this point the polished UI + PWA install both work.** Test: open the site on your phone → browser menu → **Add to Home Screen**. It installs with its own icon, opens full-screen.

---

## Push notifications setup (Steps C–E)

## C. Create the push table

Supabase → **SQL Editor** → **New query** → paste `supabase/push_schema.sql` → **Run**.

## D. Deploy the Edge Function

The function that sends a push when a message arrives lives in `supabase/functions/send-push/index.ts`.

Easiest GUI path (no terminal):
1. Supabase → left sidebar → **Edge Functions** → **Create a function**
2. Name it exactly `send-push`
3. Paste the contents of `supabase/functions/send-push/index.ts` into the editor → **Deploy**
4. In the function's **Settings → Secrets**, add:
   | Name | Value |
   |------|-------|
   | `VAPID_PUBLIC_KEY` | public key above |
   | `VAPID_PRIVATE_KEY` | private key above |

   (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically — you don't add them.)
5. Open the function file and change `mailto:you@example.com` to your real email before deploying (web-push requires a contact address).

## E. Trigger the function when a message is inserted

Supabase → **Database** → **Webhooks** → **Create a new hook**:
- Name: `on-new-message`
- Table: `messages`
- Events: **Insert** only
- Type: **Supabase Edge Functions** → select `send-push`
- Method: POST
- **Create**

Done. Now every new message fires the function, which pushes to the other party.

---

## How students turn on notifications

1. Open the app (or install it first on iPhone — required there).
2. On their dashboard there's a banner: **Enable notifications** → tap → allow.
3. That's it. They'll get a push when you reply.

You do the same on your mentor dashboard to get alerted when students post.

---

## Phone-by-phone reality (be upfront with students)

- **Android (Chrome):** works fully, even without installing. Installing is still nicer.
- **iPhone (Safari, iOS 16.4+):** must **Add to Home Screen first**, then open the installed app and enable notifications. Won't work in the Safari tab directly. The app shows a hint if they try too early.
- **Desktop Chrome/Edge:** works.

## If push ever feels unreliable on iPhone
The bulletproof cross-phone alternative is a Telegram bot alert instead of web push — same Edge Function, sends to Telegram instead. Say the word and I'll build that variant.
