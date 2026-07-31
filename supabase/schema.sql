-- ═══════════════════════════════════════════════════════════════════════
--  VAVVAL S.O — Task Scheduler Module
--  Supabase / PostgreSQL schema
--  Run in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- ═══════════════════════════════════════════════════════════════════════

-- Extensions must be created before anything references them.
create extension if not exists "pgcrypto";

-- ── ENUMS ──────────────────────────────────────────────────────────────
do $$ begin
  create type task_category as enum
    ('study','assignment','exam','project','personal','meeting','coding','revision','research','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('high','medium','low');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_status as enum ('pending','in_progress','completed','archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_repeat as enum ('none','daily','weekly','monthly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type user_role as enum ('student','admin');
exception when duplicate_object then null; end $$;

-- ── USERS ──────────────────────────────────────────────────────────────
create table if not exists users (
  user_id       uuid primary key default gen_random_uuid(),
  full_name     text        not null,
  email         text        not null,
  password_hash text        not null,
  role          user_role   not null default 'student',
  avatar_url    text,
  institution   text,
  timezone      text        not null default 'UTC',
  settings      jsonb       not null default '{}'::jsonb,
  is_suspended  boolean     not null default false,
  invited_by    uuid        references users(user_id) on delete set null,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- Email uniqueness is case-insensitive via a functional index, so no citext
-- extension is required. The API always looks up with lower(email).
create unique index if not exists users_email_lower_idx on users (lower(email));

-- ── TASKS ──────────────────────────────────────────────────────────────
create table if not exists tasks (
  task_id            uuid primary key default gen_random_uuid(),
  user_id            uuid not null references users(user_id) on delete cascade,
  title              text not null check (char_length(title) between 1 and 160),
  description        text default '',
  category           task_category not null default 'study',
  priority           task_priority not null default 'medium',
  status             task_status   not null default 'pending',
  due_date           date,
  start_time         time,
  end_time           time,
  estimated_duration integer default 60,          -- minutes
  reminder           integer default 15,          -- minutes before start; null = off
  repeat_rule        task_repeat not null default 'none',
  color              text default '#8B5CF6',
  notes              text default '',
  attachment         text,
  progress           smallint not null default 0 check (progress between 0 and 100),
  is_pinned          boolean not null default false,
  is_favorite        boolean not null default false,
  is_archived        boolean not null default false,
  is_deleted         boolean not null default false,   -- soft delete (undo / trash)
  deleted_at         timestamptz,
  completed_at       timestamptz,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists tasks_user_idx        on tasks (user_id);
create index if not exists tasks_due_idx         on tasks (user_id, due_date);
create index if not exists tasks_status_idx      on tasks (user_id, status);
create index if not exists tasks_priority_idx    on tasks (user_id, priority);
create index if not exists tasks_live_idx        on tasks (user_id) where is_deleted = false and is_archived = false;
create index if not exists tasks_search_idx      on tasks using gin (to_tsvector('simple', title || ' ' || coalesce(description,'')));

-- ── ACTIVITY LOG (History / Recent Activity) ───────────────────────────
create table if not exists task_activity (
  activity_id uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(user_id) on delete cascade,
  task_id     uuid references tasks(task_id) on delete set null,
  action      text not null,   -- created | updated | completed | archived | deleted | restored
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists activity_user_idx on task_activity (user_id, created_at desc);

-- ── STUDY SESSIONS (Timer / Pomodoro) ──────────────────────────────────
create table if not exists study_sessions (
  session_id  uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(user_id) on delete cascade,
  task_id     uuid references tasks(task_id) on delete set null,
  minutes     integer not null default 0,
  mode        text not null default 'focus',  -- focus | short_break | long_break
  started_at  timestamptz not null default now(),
  ended_at    timestamptz
);
create index if not exists sessions_user_idx on study_sessions (user_id, started_at desc);

-- ── NOTIFICATIONS ──────────────────────────────────────────────────────
create table if not exists notifications (
  notification_id uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(user_id) on delete cascade,
  task_id         uuid references tasks(task_id) on delete cascade,
  title           text not null,
  body            text default '',
  kind            text not null default 'reminder', -- reminder | overdue | upcoming | system
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

-- ── updated_at trigger ─────────────────────────────────────────────────
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end $$ language plpgsql;

drop trigger if exists tasks_updated_at on tasks;
create trigger tasks_updated_at before update on tasks
  for each row execute function set_updated_at();

drop trigger if exists users_updated_at on users;
create trigger users_updated_at before update on users
  for each row execute function set_updated_at();

-- ── Row Level Security ─────────────────────────────────────────────────
-- The API authenticates with its own JWT and connects as the service role,
-- so RLS is enabled with a deny-all default: only the server can read/write.
alter table users            enable row level security;
alter table tasks            enable row level security;
alter table task_activity    enable row level security;
alter table study_sessions   enable row level security;
alter table notifications    enable row level security;

-- ── Demo seed (optional) ───────────────────────────────────────────────
-- password below is "demo1234"
-- insert into users (full_name, email, password_hash)
-- values ('Demo Student','demo@vavval.so','$2a$10$replace_with_bcrypt_hash')
-- on conflict do nothing;

-- ── INVITES ────────────────────────────────────────────────────────────
-- Extra accounts are created by redeeming a code the owner generates in
-- Settings -> People. Registration is otherwise closed, so the public URL
-- cannot be used to create an account on this database.
create table if not exists invites (
  invite_id   uuid primary key default gen_random_uuid(),
  code        text not null,
  created_by  uuid not null references users(user_id) on delete cascade,
  label       text,
  email       text,
  max_uses    int  not null default 1 check (max_uses between 1 and 50),
  uses        int  not null default 0,
  expires_at  timestamptz,
  revoked     boolean not null default false,
  created_at  timestamptz not null default now()
);
create unique index if not exists invites_code_lower_idx on invites (lower(code));
create index if not exists invites_created_by_idx on invites (created_by);

create table if not exists invite_redemptions (
  redemption_id uuid primary key default gen_random_uuid(),
  invite_id     uuid references invites(invite_id) on delete set null,
  user_id       uuid not null references users(user_id) on delete cascade,
  code          text not null,
  created_at    timestamptz not null default now()
);
create index if not exists invite_redemptions_user_idx on invite_redemptions (user_id);

create index if not exists tasks_user_updated_idx on tasks (user_id, updated_at desc);
