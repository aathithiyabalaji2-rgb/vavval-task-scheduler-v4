import { allow, body, handler, HttpError, rateLimit } from '../_lib/http';
import { hasDb, one, sql } from '../_lib/db';
import { authCookie, hashPassword, signToken } from '../_lib/auth';
import { parse, registerSchema } from '../_lib/validators';
import { assertCanRegister } from '../_lib/access';

export default handler(async (req, res) => {
  allow(req, 'POST');
  // Tight: this is the endpoint someone would hammer to guess invite codes.
  rateLimit(req, 6, 60_000);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const input = parse(registerSchema, body(req));

  // Throws unless registration is open, or the invite code is valid. Returns
  // the invite row (already decremented) so the redemption can be recorded.
  const invite = await assertCanRegister(input.email, input.invite_code);

  const exists = await one('select user_id from users where lower(email) = $1', [input.email]);
  if (exists) throw new HttpError(409, 'An account with this email already exists', 'email_taken');

  // The first account to exist owns the deployment.
  const existing = await one<{ n: string }>('select count(*)::text as n from users');
  const isFirst = Number(existing?.n ?? 0) === 0;

  const password_hash = await hashPassword(input.password);
  const [user] = await sql<{ user_id: string; email: string; full_name: string; role: 'student' | 'admin' }>(
    `insert into users (full_name, email, password_hash, institution, role, invited_by)
     values ($1,$2,$3,$4,$5,$6)
     returning user_id, email, full_name, role`,
    [
      input.full_name,
      input.email,
      password_hash,
      input.institution ?? null,
      isFirst ? 'admin' : 'student',
      invite?.invite_id ? await ownerOf(invite.invite_id) : null,
    ],
  );

  if (invite) {
    await sql(
      'insert into invite_redemptions (invite_id, user_id, code) values ($1,$2,$3)',
      [invite.invite_id, user.user_id, invite.code],
    );
  }

  const token = signToken(user, false);
  res.setHeader('Set-Cookie', authCookie(token, false));
  return { token, user };
});

/** Who issued a given invite — recorded on the new account as invited_by. */
async function ownerOf(inviteId: string): Promise<string | null> {
  const row = await one<{ created_by: string }>('select created_by from invites where invite_id = $1', [inviteId]);
  return row?.created_by ?? null;
}
