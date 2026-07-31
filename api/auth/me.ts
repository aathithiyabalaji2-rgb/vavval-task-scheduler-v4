import { allow, handler, HttpError, notFound } from '../_lib/http';
import { hasDb, one } from '../_lib/db';
import { clearCookie, requireUser } from '../_lib/auth';

export default handler(async (req, res) => {
  allow(req, 'GET', 'DELETE');

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', clearCookie);
    return { loggedOut: true };
  }

  const auth = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const user = await one(
    `select user_id, full_name, email, role, avatar_url, institution, timezone, settings, created_at
     from users where user_id = $1`,
    [auth.user_id],
  );
  if (!user) throw notFound('User no longer exists');
  return { user };
});
