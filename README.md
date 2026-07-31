<div align="center">

# VAVVAL S.O — Task Scheduler Module

**Plan Today. Achieve Tomorrow.**

A premium, glassmorphic task-scheduling module for the VAVVAL Student Operating System.
React 19 · Vite · TypeScript · Tailwind · Framer Motion · Vercel Serverless · Supabase Postgres

</div>

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

The app boots straight into a **seeded demo workspace** — no database required. Sign in with any
email and password to explore every screen with realistic data.

```bash
npm run build        # production bundle -> dist/
npm run preview      # serve the production build
npm run typecheck    # tsc --noEmit
```

---

## Deploying to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel → **Add New → Project → Import** the repo. Framework is detected as **Vite**; leave the
   defaults (`npm run build`, output `dist`).
3. Add the environment variables below under **Settings → Environment Variables**.
4. Deploy. The `/api/*` TypeScript files are compiled automatically into serverless functions —
   no extra configuration, no code changes.

### Environment variables

| Variable | Where | Required | Notes |
|---|---|---|---|
| `DATABASE_URL` | Server | ✅ for live mode | Supabase pooled connection string (port `6543`, `?sslmode=require`) |
| `JWT_SECRET` | Server | ✅ for live mode | 48+ random bytes. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Server | — | Default `7d` (`30d` when "remember me" is on) |
| `CORS_ORIGINS` | Server | — | Comma-separated allow-list; same-origin by default |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Server | — | Only if you add Supabase Storage/Auth helpers |
| `CLOUDINARY_*` | Server | — | Only if you wire up file uploads |
| `VITE_API_URL` | Client | — | Leave blank to call `/api` on the same origin |
| `VITE_DEMO_MODE` | Client | — | `true` forces the offline demo store |

Copy `.env.example` to `.env` for local development.

### Database setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](./supabase/schema.sql) and run it.
3. Copy **Settings → Database → Connection string → URI** into `DATABASE_URL`.

Neon or any other Postgres works too — the same schema and the same `pg` driver apply.

---

## How live vs demo mode works

On boot the client calls `GET /api/health`.

* `{ db: true, auth: true }` → **live mode**: every read and write goes through the serverless API
  into Postgres.
* Anything else (no database configured, API unreachable, or `VITE_DEMO_MODE=true`) → **demo mode**:
  a seeded local store so the UI is fully explorable before infrastructure exists.

LocalStorage is used for **UI preferences only** (theme, sidebar state, notification toggles) plus
the demo dataset. Real task data always lives in Postgres.

---

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service + database status |
| `POST` | `/api/auth/register` | Create an account (bcrypt + JWT) |
| `POST` | `/api/auth/login` | Sign in, sets an HttpOnly cookie and returns a token |
| `GET` / `DELETE` | `/api/auth/me` | Current user / sign out |
| `GET` | `/api/tasks` | List with `scope`, `search`, `category`, `priority`, `status`, `from`, `to`, `sort`, `page`, `limit` |
| `POST` | `/api/tasks` | Create |
| `DELETE` | `/api/tasks` | Bulk delete (`{ ids, mode: soft \| hard \| completed }`) |
| `GET` / `PUT` / `PATCH` / `DELETE` | `/api/tasks/:id` | Read, update, action, delete (`?hard=true` to purge) |
| `GET` | `/api/dashboard` | Counters, today's timeline, active task, recent activity |
| `GET` | `/api/analytics?range=7\|30\|90` | Trend, category, priority and status series |
| `GET` | `/api/history?tab=…` | Completed, archived, trash, updated, created |

`PATCH /api/tasks/:id` accepts `{ action }` — one of `complete`, `reopen`, `start`, `archive`,
`unarchive`, `restore`, `pin`, `favorite`.

Every response is enveloped: `{ success: true, data }` or `{ success: false, error: { code, message, details } }`.

---

## Feature map

**Dashboard** — animated counters for today / upcoming / overdue / completed / pending / high-priority /
assignments / projects, daily-weekly-monthly progress rings, today's timeline, current active task,
Pomodoro timer, upcoming list, recent activity, quick actions.

**Task list** — live search, category / priority / status filter chips, six sort modes, grouped by
overdue-today-upcoming-later, bulk select and delete, clear-completed, drag to reorder, expand/collapse,
pin, favourite, duplicate, archive, soft delete with **undo**, and a live countdown on every card.

**Calendar** — month, week, day and agenda views; drag a task to another day to reschedule;
double-click an empty day to create; today highlighted; colour-coded by category.

**Analytics** — completion trend (area), study minutes (line), category split (donut), priority
breakdown (bar), four animated progress rings and a per-category performance table.

**History** — completed, archived, trash, recently updated and recently created tabs, an activity
log, CSV/JSON export and permanent purge.

**Everywhere** — command palette (`⌘/Ctrl + K`), `N` to create, browser + in-app reminders,
overdue alerts, confetti on completion, toast notifications with undo, dark and light themes,
skeleton loaders, 404 / 500 / network error states, and full responsiveness down to mobile.

---

## Project structure

```
├── api/                     Vercel serverless functions
│   ├── _lib/                db, auth, http, validators, shared SQL
│   ├── auth/                register · login · me
│   ├── tasks/               index (list/create/bulk) · [id] (CRUD/actions)
│   ├── dashboard.ts  analytics.ts  history.ts  health.ts
├── src/
│   ├── components/          background · ui · tasks · dashboard
│   ├── contexts/            Auth · UI preferences · TaskModal
│   ├── hooks/               useTasks · useReminders · usePomodoro · useShortcuts
│   ├── layouts/             AppLayout · Sidebar · Topbar
│   ├── pages/               Login · Register · Dashboard · Tasks · Calendar · Analytics · History · Settings · 404 · 500
│   ├── services/            api (live/demo router) · http · demoStore
│   ├── types/  utils/  constants/  routes/
├── supabase/schema.sql
└── vercel.json
```

---

## Security

* bcrypt password hashing (10 rounds), never stored in plain text
* JWT sessions delivered as `HttpOnly; Secure; SameSite=Lax` cookies **and** bearer tokens
* Zod validation on every request payload, with field-level error messages surfaced in the UI
* Parameterised SQL exclusively — no string-concatenated queries
* Whitelisted sort columns and enum casts
* Per-endpoint rate limiting on auth and write routes
* Security headers (`nosniff`, `X-Frame-Options`, HSTS, Referrer-Policy, Permissions-Policy) via `vercel.json`
* Row Level Security enabled on all tables — only the server role can read or write

## Performance & accessibility

Route-level code splitting with `React.lazy`, vendor chunk splitting, GPU-accelerated transforms only,
`prefers-reduced-motion` respected throughout, skeleton loaders instead of spinners, memoised cards,
debounced search, semantic landmarks, visible focus rings, `aria-label`s on every icon-only control,
and full keyboard operation.

---

© VAVVAL S.O — Task Scheduler Module · v1.0.0

## Appearance & performance

**Themes** — six palettes (Midnight, Nebula, Ocean, Forest, Ember and the light
Frost) selectable from the palette icon in the topbar or from Settings →
Appearance. Each theme only re-points CSS custom properties in `src/index.css`,
including the Tailwind `primary-*` / `secondary-*` scales, so every component
re-skins without a single conditional in a component file.

**Performance tiers** — `Full`, `Balanced` (default) and `Lite`, set on
`<html data-fx="…">`. The tier is auto-detected on first load from
`deviceMemory`, `hardwareConcurrency`, `prefers-reduced-motion` and Save-Data,
then stored in preferences. It controls how much `backdrop-filter` and
decorative motion the UI spends:

| | Full | Balanced | Lite |
|---|---|---|---|
| Blur on cards | yes | no | no |
| Blur on topbar/sidebar/modals | yes | yes | no |
| Animated aurora | yes | static | hidden |

If scrolling ever stutters, drop to **Lite** — `backdrop-filter` is by a wide
margin the most expensive thing a glass interface does, because every blurred
element forces the compositor to re-read the pixels painted behind it.

## Quick add syntax

The capture bar at the top of the Tasks page parses plain English:

```
Physics revision tomorrow 6pm #study !high 90m
```

| Token | Examples |
|---|---|
| Date | `today`, `tonight`, `tomorrow`, `friday`, `next friday`, `in 3 days`, `2026-03-12` |
| Time | `6pm`, `6:30pm`, `18:00`, `at 9am` |
| Category | `#study`, `#exam`, `#assignment`, … |
| Priority | `!high`, `!med`, `!low` |
| Estimate | `90m`, `2h`, `1.5h` |

Anything left over becomes the title. A live read-back under the field shows
exactly what was understood before you press Enter.

## Keyboard shortcuts

`⌘/Ctrl + K` command palette · `N` new task · `F` focus mode · `?` shortcut
sheet · `G` / `T` / `C` / `A` jump to Dashboard, Tasks, Calendar, Analytics.

## Accounts

The first account you create owns the deployment; public sign-ups close behind
it automatically. You then sign in with that same email and password on your
phone, laptop, or anything else, and every device reads and writes the same
Postgres rows.

### Adding other people

Extra accounts are added by invite, from **Settings → People** (visible only to
the owner):

1. Press **Invite**, optionally name who it is for, pick an expiry, **Create
   code**. The invite link is copied to your clipboard immediately.
2. Send them the link — `…/register?invite=ABCD-EFGH-JKLM` prefills the code —
   or read them the code, which uses an alphabet with no `O/0` or `I/1` so it
   survives being read down a phone.
3. They register once. The code is consumed and cannot be reused.

Codes are single-use and expire in 14 days by default. You can revoke an unused
one at any time.

**Accounts are fully isolated.** Every task query in the API is predicated on
`user_id`, so nobody can see anybody else's tasks — including you. The People
panel shows names, emails, last sign-in and a task *count*, never contents.

- **Suspend** blocks sign-in and cuts any live session within seconds, while
  keeping all of that person's data. Reversible.
- **Delete** removes the account and every task, activity row and redemption
  that belongs to it, by database cascade. Not reversible.
- The owner account cannot suspend or delete itself, so the deployment can never
  be left with nobody able to administer it.

Set `ALLOW_REGISTRATION=true` if you would rather let anyone with the URL sign
up without a code, or `ALLOW_REGISTRATION=false` to close registration entirely.

### How sync works

Vercel functions are request/response, so there is no socket to hold open.
Instead each client polls `GET /api/sync` — a single aggregate that returns a
version stamp for your data — every six seconds, and only refetches the real
endpoints when the stamp moves. The poll stops completely while the tab is
hidden and fires immediately on focus, so a phone in your pocket is not waking a
lambda all day, but picking it up shows fresh data straight away.

That same poll is how a suspended session finds out: a JWT stays valid until it
expires, so the suspension flag rides along on a request every client is already
making, rather than costing a database lookup on every single API call.

The badge in the topbar always tells you the truth about the current device:

| Badge | Meaning |
|---|---|
| **Synced** | Connected; changes propagate within a few seconds |
| **Syncing** | Checking for changes right now |
| **Paused** | You have an editor open — see below |
| **Offline** | No connection; the badge returns to Synced when you are back |
| **Local** | ⚠️ No database configured — this browser only, nothing is syncing |

### How your data is protected

Two devices on one account means the same task can be open in two places, so
there are three specific guards against losing work:

1. **Writes are version-checked.** Opening the task editor captures the row's
   `updated_at` and sends it back with the save. If the other device has touched
   the task in the meantime the API returns `409 stale_write` and refuses the
   write, rather than silently overwriting the newer edit. The UI reloads the
   current version and tells you to redo the change.
2. **Sync never refetches under an open form.** While the editor is open, live
   sync keeps reading the stamp but holds the invalidation back — a change
   arriving from your phone can never reset a half-typed form. The pending
   refresh is flushed the moment you close the editor.
3. **Optimistic updates roll back.** Ticking, pinning and favouriting patch the
   cache immediately for a fast feel, but on any error the previous cache
   snapshot is restored, so the screen never shows a change the database
   rejected.

**If the badge says "Local", nothing is syncing.** The app falls back to a local
demo store when `/api/health` reports no database, and each device then quietly
writes to its own `localStorage`. Set `DATABASE_URL` and `JWT_SECRET` in your
Vercel project settings, redeploy, and sign in again.

### A note on the function count

Vercel's Hobby plan caps a deployment at 12 serverless functions. This project
uses 11, which is why `/api/admin` serves both users and invites from one file
behind a `?resource=` parameter. If you add endpoints, keep an eye on that
ceiling — going over it fails the build, not just the request.
