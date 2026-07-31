# Deploying VAVVAL S.O — Task Scheduler

## 1 · Database (Supabase)

1. Create a project → wait for provisioning.
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
   *Upgrading an existing database?* Run `supabase/migrations/002_multi_user.sql`
   as well — it adds the invites tables and the suspension flag, promotes your
   existing first account to owner, and is safe to run more than once.
3. **Settings → Database → Connection string → URI**. Use the **pooled** connection
   (host contains `pooler`, port `6543`) — serverless functions open many short-lived connections.
4. Append `?sslmode=require` if it is not already present.

## 2 · Secrets

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3 · Vercel

```bash
npm i -g vercel
vercel link
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel --prod
```

Or import the GitHub repo from the Vercel dashboard and add the same two variables under
**Settings → Environment Variables** (Production, Preview and Development).

## 4 · Verify

* `https://<your-app>.vercel.app/api/health` → `{"success":true,"data":{"db":true,"auth":true,...}}`
* Register an account, create a task, reload — it persists.
* If `db` is `false`, the app silently falls back to demo mode: re-check `DATABASE_URL`.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `db: false` on `/api/health` | `DATABASE_URL` missing in that environment | Add it to Production **and** Preview, then redeploy |
| `503 db_unavailable` | Same as above | Same |
| `self signed certificate in certificate chain` | TLS chain | Already handled (`ssl.rejectUnauthorized = false`); confirm `?sslmode=require` |
| `too many connections` | Direct (5432) connection string | Switch to the pooled `6543` URI |
| `401 unauthorized` right after login | `JWT_SECRET` differs between deployments | Set one value across all environments and redeploy |
| Blank page on a deep link | SPA fallback | `vercel.json` already rewrites non-`/api` routes to `index.html` |

---

## Build error: `sh: line 1: vite: command not found` (exit 127)

The log has **no "Installing dependencies" step** — Vercel never ran `npm install`, because it found
no `package.json` in the directory it is building from.

**Check your repo layout on GitHub.** The root must look like this:

```
your-repo/
├── package.json        ← must be at the TOP level
├── vercel.json
├── index.html
├── vite.config.ts
├── api/
└── src/
```

If instead it looks like `your-repo/vavval-task-scheduler/package.json`, pick one fix:

**A · Point Vercel at the subfolder (no git changes)**
Vercel → Project → **Settings → Build and Deployment → Root Directory** → set to
`vavval-task-scheduler` → Save → **Deployments → ⋯ → Redeploy** (uncheck "use existing build cache").

**B · Flatten the repo (recommended)**

```bash
git mv vavval-task-scheduler/* vavval-task-scheduler/.[!.]* .
rmdir vavval-task-scheduler
git commit -m "Move project to repository root"
git push
```

### Also confirm these settings

Vercel → **Settings → Build and Deployment**:

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Build Command | leave on **Override: off** (or `npm run build`) |
| Install Command | leave on **Override: off** (or `npm install`) |
| Output Directory | `dist` |
| Node.js Version | 20.x or 22.x |

An **empty or overridden Install Command** produces exactly this error too — dependencies never land
in `node_modules`, so the `vite` binary does not exist. Dashboard overrides take precedence over
`vercel.json`, so clear them if they were set.

After changing Root Directory or settings, always redeploy **without** the build cache.
