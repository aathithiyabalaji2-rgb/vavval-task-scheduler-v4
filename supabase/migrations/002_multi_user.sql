-- ═══════════════════════════════════════════════════════════════════════
--  VAVVAL S.O — Migration 002: invite-based multi-user
--  Safe to run more than once. Run in Supabase -> SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════

-- ── Suspension ─────────────────────────────────────────────────────────
-- A suspended account keeps its data but cannot sign in, and any live
-- session is cut off within a few seconds by the /api/sync check.
alter table users add column if not exists is_suspended boolean not null default false;
alter table users add column if not exists invited_by   uuid references users(user_id) on delete set null;

-- ── Ownership ──────────────────────────────────────────────────────────
-- The earliest account owns the deployment. Promote it once so the People
-- panel has an admin even on a database created before this migration.
update users
   set role = 'admin'
 where user_id = (select user_id from users order by created_at asc limit 1)
   and role <> 'admin';

-- ── INVITES ────────────────────────────────────────────────────────────
create table if not exists invites (
  invite_id   uuid primary key default gen_random_uuid(),
  code        text not null,
  created_by  uuid not null references users(user_id) on delete cascade,
  label       text,
  email       text,                       -- optional: lock the code to one address
  max_uses    int  not null default 1 check (max_uses between 1 and 50),
  uses        int  not null default 0,
  expires_at  timestamptz,
  revoked     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Codes are compared case-insensitively, so uniqueness must be too.
create unique index if not exists invites_code_lower_idx on invites (lower(code));
create index if not exists invites_created_by_idx on invites (created_by);

-- Who redeemed which code — kept even if the invite row is later deleted.
create table if not exists invite_redemptions (
  redemption_id uuid primary key default gen_random_uuid(),
  invite_id     uuid references invites(invite_id) on delete set null,
  user_id       uuid not null references users(user_id) on delete cascade,
  code          text not null,
  created_at    timestamptz not null default now()
);
create index if not exists invite_redemptions_user_idx on invite_redemptions (user_id);

-- ── Per-user isolation, restated ───────────────────────────────────────
-- Every task already carries user_id with `on delete cascade`, so removing an
-- account removes its tasks and activity with it. Nothing is shared between
-- accounts; there is no query in the API that reads tasks without a
-- `user_id = $n` predicate.
create index if not exists tasks_user_updated_idx on tasks (user_id, updated_at desc);
