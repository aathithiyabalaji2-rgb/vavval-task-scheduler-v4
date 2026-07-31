import { allow, badRequest, body, forbidden, handler, HttpError, notFound, q } from './_lib/http';
import type { VercelRequest } from '@vercel/node';
import { hasDb, one, sql } from './_lib/db';
import { generateCode, requireOwner, type InviteRow } from './_lib/access';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ManagedUser {
  user_id: string;
  full_name: string;
  email: string;
  role: 'student' | 'admin';
  institution: string | null;
  is_suspended: boolean;
  last_login_at: string | null;
  created_at: string;
  task_count: number;
  is_owner: boolean;
}

/**
 * /api/admin — owner-only workspace administration.
 *
 * Users and invites share one function deliberately: Vercel's Hobby plan caps
 * a deployment at 12 serverless functions and the rest of the API already uses
 * 10, so splitting these two would sit the project exactly on the ceiling and
 * the next endpoint anyone adds would fail the build.
 *
 *   ?resource=users
 *     GET                every account, with task counts
 *     PATCH  &id=uuid    { action: 'suspend' | 'restore' }
 *     DELETE &id=uuid    delete the account; its tasks cascade with it
 *
 *   ?resource=invites
 *     GET                codes, newest first
 *     POST               mint a code
 *     DELETE &id=uuid    revoke a code (kept, for the audit trail)
 *
 * Accounts are fully isolated. Every task query in this API is predicated on
 * user_id and nothing here breaks that: the owner sees counts, never contents.
 */
export default handler(async (req) => {
  allow(req, 'GET', 'POST', 'PATCH', 'DELETE');
  const owner = await requireOwner(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const resource = q(req, 'resource');
  if (resource === 'invites') return invites(req, owner.user_id);
  if (resource === 'users') return users(req, owner.user_id);
  throw badRequest('Unknown resource — expected "users" or "invites"');
});

/* ── Invites ──────────────────────────────────────────────────────── */

async function invites(req: VercelRequest, ownerId: string) {
  if (req.method === 'GET') {
    const rows = await sql<InviteRow & { redeemed_by: string | null }>(
      `select i.invite_id, i.code, i.label, i.email, i.max_uses, i.uses,
              i.expires_at, i.revoked, i.created_at,
              (select string_agg(u.full_name, ', ')
                 from invite_redemptions r
                 join users u on u.user_id = r.user_id
                where r.invite_id = i.invite_id) as redeemed_by
         from invites i
        order by i.created_at desc
        limit 50`,
    );
    return { invites: rows };
  }

  if (req.method === 'DELETE') {
    const id = q(req, 'id') ?? '';
    if (!UUID.test(id)) throw badRequest('Invalid invite id');
    const [row] = await sql('update invites set revoked = true where invite_id = $1 returning invite_id', [id]);
    if (!row) throw notFound('Invite not found');
    return { revoked: true };
  }

  if (req.method !== 'POST') throw badRequest(`Cannot ${req.method} an invite`);

  const payload = body<{ label?: string; email?: string; max_uses?: number; expires_in_days?: number }>(req);
  const label = String(payload.label ?? '').trim().slice(0, 60) || null;
  const email = String(payload.email ?? '').trim().toLowerCase() || null;
  const maxUses = Math.min(Math.max(Number(payload.max_uses ?? 1) || 1, 1), 50);
  const days = Number(payload.expires_in_days ?? 14);
  const expires = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null;

  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw badRequest('Enter a valid email address');

  const [invite] = await sql<InviteRow>(
    `insert into invites (code, created_by, label, email, max_uses, expires_at)
     values ($1,$2,$3,$4,$5,$6)
     returning invite_id, code, label, email, max_uses, uses, expires_at, revoked, created_at`,
    [generateCode(), ownerId, label, email, maxUses, expires],
  );
  return { invite };
}

/* ── Users ────────────────────────────────────────────────────────── */

async function users(req: VercelRequest, ownerId: string) {
  if (req.method === 'GET') {
    const rows = await sql<ManagedUser>(
      `select u.user_id, u.full_name, u.email, u.role, u.institution,
              u.is_suspended, u.last_login_at, u.created_at,
              (select count(*) from tasks t
                where t.user_id = u.user_id and t.is_deleted = false)::int as task_count,
              (u.user_id = (select user_id from users order by created_at asc limit 1)) as is_owner
         from users u
        order by u.created_at asc`,
    );
    return { users: rows };
  }

  const id = q(req, 'id') ?? '';
  if (!UUID.test(id)) throw badRequest('Invalid user id');

  const target = await one<{ user_id: string; full_name: string }>(
    'select user_id, full_name from users where user_id = $1',
    [id],
  );
  if (!target) throw notFound('That account no longer exists');

  // The owner cannot lock or delete themselves — that would leave the
  // deployment with nobody able to administer it.
  const first = await one<{ user_id: string }>('select user_id from users order by created_at asc limit 1');
  if (first?.user_id === id) throw forbidden('The owner account cannot be suspended or removed.');
  if (id === ownerId) throw forbidden('You cannot do that to your own account.');

  if (req.method === 'DELETE') {
    // tasks, activity and redemptions all cascade from users.user_id
    await sql('delete from users where user_id = $1', [id]);
    return { deleted: true, full_name: target.full_name };
  }

  if (req.method !== 'PATCH') throw badRequest(`Cannot ${req.method} a user`);

  const action = String(body<{ action?: string }>(req).action ?? '');
  if (action !== 'suspend' && action !== 'restore') throw badRequest('Unknown action');

  const [row] = await sql<{ user_id: string; is_suspended: boolean; full_name: string }>(
    'update users set is_suspended = $2 where user_id = $1 returning user_id, is_suspended, full_name',
    [id, action === 'suspend'],
  );
  return { user: row };
}
