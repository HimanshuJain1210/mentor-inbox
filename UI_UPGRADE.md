# UI upgrade — app layout + install

## What changed
The app now has a proper **app layout**:
- **On laptop:** a fixed left sidebar for navigation (Issues, Slots, Learn, etc.), with the content using the screen properly — no more narrow column with empty sides.
- **On phone:** the sidebar becomes a **bottom tab bar** (like a native app), content goes full-width.

Same colours, type, and cards as before — just re-housed in a real app frame. The old centered layout is kept only for focused screens (login, one-time setup, a single issue thread).

## To deploy
Just upload the changed files to GitHub → Vercel redeploys. Changed:
- `app/globals.css`
- `app/student/page.js`
- `app/mentor/page.js`
- `components/AppShell.js` (new)

No database or env changes. Nothing else to do.

## Installing as a phone app (already built)
This was set up earlier and still works — the redesign doesn't change it:

**Android (Chrome):** open the site → Chrome menu (⋮) → **Add to Home screen** / **Install app**.

**iPhone (Safari):** open the site → Share button → **Add to Home Screen**. (iPhone requires installing before web-push notifications work.)

If the install option doesn't appear on Android, it means the deploy didn't include `public/manifest.json` and `public/sw.js` — make sure the whole `public/` folder is on GitHub.
