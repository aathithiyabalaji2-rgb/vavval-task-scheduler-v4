import { allow, body, handler, HttpError, rateLimit, unauthorized } from '../_lib/http';
import { hasDb, one, sql } from '../_lib/db';
import { authCookie, signToken, verifyPassword } from '../_lib/auth';
import { loginSchema, parse } from '../_lib/validators';

export default handler(async (req, res) => {
  allow(req, 'POST');
  rateLimit(req, 15, 60_000);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const { email, password, remember } = parse(loginSchema, body(req));

  const row = await one<{
    user_id: string; email: string; full_name: string; role: 'student' | 'admin';
    password_hash: string; is_suspended: boolean;
  }>(
    'select user_id, email, full_name, role, password_hash, is_suspended from users where lower(email) = $1',
    [email],
  );

  // Constant-ish response: identical error for unknown email and wrong password.
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    throw unauthorized('Incorrect email or password');
  }

  // Checked after the password so a suspended account is not distinguishable
  // from a wrong password to someone who does not know the password.
  if (row.is_suspended) {
    throw new HttpError(403, 'This account has been suspended by the workspace owner.', 'suspended');
  }

  const user = { user_id: row.user_id, email: row.email, full_name: row.full_name, role: row.role };
  const token = signToken(user, Boolean(remember));
  await sql('update users set last_login_at = now() where user_id = $1', [user.user_id]);
  res.setHeader('Set-Cookie', authCookie(token, Boolean(remember)));
  return { token, user };
});
