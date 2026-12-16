# resurface-app

Spaced-repetition study app. You keep your own decks, practise them, generate
questions from a lecture, and read notes. React 18 + Vite 7, no TypeScript.
Accounts and study data live in Supabase. Question generation and Resurface AI
run in `resurface-backend`, so the model key never reaches the browser.

Related repos: `resurface-backend`, `resurface-landing`.

Live at **app.tryresurface.com**. The API is **api.tryresurface.com**.

---

## Where this sits

```
   sign in (Google, or email + password)
        │
        ▼
   Supabase ── decks, questions, progress, SR schedule, notes
   (RLS)      Postgres decides what a session can touch

   Generate / Resurface AI → resurface-backend → Gemini
                              (key stays server-side)

   offline ── IndexedDB keeps a copy of the signed-in account,
              so the app opens with no connection. Writes still
              go to the server, and wait in a queue if they cannot.
```

The server is the source of truth. The app ships no question bank. An old
Year 1 set sits in `content/decks/` and is kept out of the build.

localStorage holds the theme and that queue of failed writes, and nothing
else. `pq_*` keys are legacy and must not be renamed.

## Running locally

```bash
npm install
npm run dev            # http://localhost:5173
```

Generate and Resurface AI call `resurface-backend`. Run that repo alongside
this one (`npm run dev` there serves :3001), or point at a deployed instance:

```bash
cp .env.example .env.local
# VITE_API_BASE=https://api.tryresurface.com
```

The Supabase URL and publishable key are committed in `src/lib/supabase.js`
and are what a normal run uses. The env vars override them. The service-role
key must never be set as a `VITE_` variable.

## Layout

| Path | What lives there |
| --- | --- |
| `src/modes/` | Practice: the queue, the session, the summary |
| `src/views/` | Home, Study, Generate, Notes, Leaderboard, What's new, Profile, Admin |
| `src/ui/` | Shared pieces and `theme.js`, the design tokens |
| `src/lib/` | Anything with no React in it: `sm2`, the write queue, offline storage |
| `src/data/` | How a question is shaped once it has been loaded |
| `content/decks/` | The old bank. Not fetched, not bundled |
| `supabase/migrations/` | The database, in order. See `supabase/README.md` |
| `tests/` | Vitest. No browser |

## Scripts

```bash
npm run dev          npm run build        npm run preview
npm run lint         npm test             npm run test:watch
```

`npx vite preview --port 4173` is what the scripts in `scripts/` expect.

## What's built

- Decks you own, nested as deep as you like, ordered by hand
- Practice on a spaced-repetition schedule, with an optional timer, bookmarks, and past sessions
- Question generation from pasted text, a PDF, images, or a PowerPoint deck
- Study notes, and Resurface AI on a line you select
- A weekly leaderboard, a What's new page, light and dark themes
- Offline use from the signed-in account's copy on the device

## Sign-in

Google is the primary path. Email and a password is the other. A 6-digit code
is only for confirming a new account and for resetting a password.
