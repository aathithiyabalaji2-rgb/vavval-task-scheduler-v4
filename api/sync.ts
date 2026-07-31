import { allow, handler, HttpError } from './_lib/http';
import { hasDb, one } from './_lib/db';
import { requireUser } from './_lib/auth';

/**
 * GET /api/sync — a version stamp for this account's data.
 *
 * Deliberately tiny: one query, no rows returned. Clients poll it every few
 * seconds and only refetch the real endpoints when the stamp moves, so a phone
 * left open on the dashboard costs almost nothing.
 *
 * `stamp` changes on any write because the tasks table has an updated_at
 * trigger; `count` catches hard deletes, which touch no surviving row.
 *
 * It also carries the suspension flag. A JWT stays valid until it expires, so
 * without this a suspended account would keep working for up to a week. Since
 * every signed-in client already polls this endpoint, folding the check in here
 * cuts a suspended session within seconds and costs no extra round trip.
 */
export default handler(async (req) => {
  allow(req, 'GET');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const row = await one<{ n: string; v: string | null; suspended: boolean | null }>(
    `select count(t.*)::text as n,
            max(t.updated_at)  as v,
            (select is_suspended from users where user_id = $1) as suspended
       from tasks t
      where t.user_id = $1`,
    [user.user_id],
  );

  if (row?.suspended === null) {
    throw new HttpError(401, 'This account no longer exists.', 'account_gone');
  }
  if (row?.suspended) {
    throw new HttpError(403, 'This account has been suspended by the workspace owner.', 'suspended');
  }

  return {
    stamp: `${row?.v ?? '0'}|${row?.n ?? '0'}`,
    count: Number(row?.n ?? 0),
    server_time: new Date().toISOString(),
  };
});
