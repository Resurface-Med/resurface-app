# Resurface — project context

Spaced-repetition study app. People keep their own decks, practise them,
generate questions from a lecture, and read notes. React 18 + Vite 7 SPA, no
TypeScript, with generation served by `resurface-backend`. Formerly "Ascend",
and "principles-quiz" before that.

*Last verified against the code on 2026-12-16. Everything below was checked,
not remembered — if you change one of these things, change this too.*

## Where things are

| | |
| --- | --- |
| `resurface-app` | this repo — the SPA |
| `resurface-backend` | Next 16 on Vercel: `/api/generate`, `/api/explain`, `/api/keepalive` |
| `resurface-landing` | the marketing page |
| `resurface-film` | Remotion. Also where the headless Chrome binary lives, which the scripts here borrow |

Live on the Vercel team `resurface`: the app at **app.tryresurface.com**, the
backend at **api.tryresurface.com**, the landing page at
**tryresurface.com**. Repos are public (Hobby plan refuses org-owned private
repos). The live questions are rows in Postgres. `content/decks/` is the old
bank, kept in the repo and out of the build.

`npm run dev` on :5173. `npx vite preview --port 4173` is what the scripts in
`scripts/` expect to be running.

## The shape of it

**Server-first.** Postgres is the single source of truth. localStorage holds
the theme and a queue of writes that failed mid-session, and nothing else.
`pq_*` keys are legacy from "principles-quiz" and must never be renamed —
they are invisible to users and renaming them wipes everyone's progress.

**Offline** (2026-10-19). The one exception: IndexedDB keeps a copy of the
signed-in account's snapshot (`src/lib/offlineStore.js`) and its question
images, so the app opens at once and works with no connection. The copy is
only ever read into the screen, never written over the server; writes still
go through the queue. On a load from the server, writes it may not have yet
are laid back over the result (`src/lib/overlay.js`, tested), or an answer
given offline would count from the old total. `lib/online.js` holds whether
the server is reachable; anything server-only (Generate, Resurface AI,
leaderboard, Admin, photos, share links, new decks) checks it. The service
worker keeps every built file from `precache.json` (written by
`vite.config.js`). Sign-out wipes the copy. To check it, drive the built
app with the server stopped and Supabase failed at the network layer (CDP
`Fetch`); reasoning about offline is not checking it.

**Decks are the one container.** A deck holds questions and can hold decks,
to any depth; every one is a row you own and the app ships none. Questions
filter by `leaf` (a deck id), never by name — two decks may share a name.

**Order is manual** (2026-10-15). `position` is a sparse integer, 1024
apart, so a move writes one row — the midpoint of its new neighbours — and
siblings are only renumbered when there is no room (`src/lib/deckOrder.js`,
pure, tested). Moving is drag (pointer events, long-press on touch,
`src/ui/useDeckDrag.js`), Alt+arrows, and Move to… in the row's ⋯ (Move
up / Move down were cut from that menu as clutter). Four HTML5-drag attempts failed before it; don't go back.

A folders-and-decks split was tried on 2026-10-09 and reverted the same day
(`84426e3`, `198ae3c`); don't rebuild it without asking.

**There is no shipped bank.** It was `public/decks/*.json`, 506 questions for
ARU Year 1, fetched on sign-in. `2148149` removed it: being matched to one
paper is what made it good and what capped it at one cohort. The files are
kept out of the build in `content/decks/`. `GEN_ID_BASE = 1_000_000` in
`src/data/index.js` outlives it — it separated your questions from the bank's
ids 1–510, and `practice_stats`, `sr_cards` and `bookmarks` all still key on
a bare question id, so the offset stays.

**Depth is not fixed, so don't flatten it.** `decorateUserQuestion` still
puts `block` / `deck` / `cat` on each question, left from the bank's fixed
three levels. Only `block` (first step of the path) and `cat` (last) are true
at every depth; `deck` is the second step and repeats one of the others at
one and two levels, and hides the middle past three. Progress was built on
all three and was wrong everywhere but exactly three levels — `87162f5` moved
it onto the decks themselves. Walk `path`; don't add a reader of `deck`.

**Generation runs on Gemini**, `gemini-3.5-flash-lite`, free tier, 500
requests a day shared across all users. `/api/generate` and `/api/explain`
both verify a Supabase JWT and rate-limit per user. Anthropic is used only
when `GEMINI_API_KEY` is absent. The prompt lives in
`resurface-backend/lib/prompt.js`, imported by both the route and
`scripts/build-bank.mjs` so the two cannot drift.

**Study notes are published rows**, not a bank of files. `notes_index` is the
titles, `note_get` is one body, both security-definer RPCs. The titles list
is cached on the device (`src/lib/notesCache.js`); bodies stay in memory, a
few at a time. Do not download every body, and do not unpublish the set.

**Auth is Google-first.** Google is the primary path. Email and a password
is the other. A 6-digit code only confirms a new signup and resets a
password. Display name is asked once *after* sign-up, for people whose name
was invented from their email; `profiles.name_chosen` records which.

## Decisions already made — don't relitigate

**No TypeScript.** Lint plus real tests catch more here for far less work.

**Vercel, not Railway.** The backend is a separate origin, so it keeps a CORS
allowlist (`ALLOWED_ORIGINS`, union with the built-in list, not a override).

**The Supabase URL and publishable key are committed** in
`src/lib/supabase.js`. They compile into the bundle regardless and RLS is the
real boundary. The service_role key must never appear there.

**Admin is enforced in Postgres, not the client.** An `admins` table with RLS
on and no policies at all, read only by SECURITY DEFINER functions that check
it themselves (`is_admin`, `admin_overview`, `admin_people`, `admin_flags`,
`admin_tokens_*`, …). Hiding the nav item hides nothing — `leaderboard_week()`
was anon-callable and leaked every display name until 2026-09-27.

## Scripts

| | |
| --- | --- |
| `scripts/build-bank.mjs` | lectures → bank. `ingest` / `generate` / `merge`, with a review stop between each |
| `scripts/make-posts.mjs` | bank questions → Instagram carousels |
| `scripts/make-qr.mjs` | QR codes, decoded back out of their own PNGs to prove they scan |
| `scripts/netcheck.sh` | which hosts the app needs are reachable — for filtered campus wifi |
| `scripts/audit-questions.mjs` | the bank's own checks |

Several render HTML through the headless Chrome in `resurface-film` and
screenshot it. That is also the way to check any visual work in this repo:
build, preview, screenshot, look. Do not reason about appearance.

## How to work here

Push straight to main; production auto-deploys and that is how Rafil reviews.
Check `git status` and `git log` in all three repos first — other agents edit
the same working copies between and during sessions.

Never use `npx vercel` — the CLI is signed in to the wrong account. Use the
Vercel MCP.

See `~/.claude/.../memory/` for Rafil's UI taste, the question spec, and the
running list of what has already been tried and rejected.
