import { randomBytes } from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { one, sql } from './db';
import { forbidden, HttpError } from './http';
import { requireUser, type AuthUser } from './auth';

const flag = (v: string | undefined, fallback: boolean) =>
  v === undefined ? fallback : v.toLowerCase() === 'true';

/* ── Ownership ────────────────────────────────────────────────────────
   The earliest account owns the deployment. Role is the fast path; the
   created_at fallback keeps a pre-migration database usable.            */

export async function isOwner(user: AuthUser): Promise<boolean> {
  if (user.role === 'admin') return true;
  const first = await one<{ user_id: string }>('select user_id from users order by created_at asc limit 1');
  return first?.user_id === user.user_id;
}

/** Authenticates, then refuses anyone who does not own this deployment. */
export async function requireOwner(req: VercelRequest): Promise<AuthUser> {
  const user = requireUser(req);
  if (!(await isOwner(user))) throw forbidden('Only the workspace owner can do that.');
  return user;
}

/* ── Registration ─────────────────────────────────────────────────────
   Open until the first account exists, then invite-only. Overridable:
     ALLOW_REGISTRATION=false  never open, not even for the first account
     ALLOW_REGISTRATION=true   open to anyone, no invite needed
     SINGLE_USER_EMAIL=…       only this address may ever register        */

export interface RegistrationState {
  /** Anyone may register without a code. */
  open: boolean;
  /** A valid invite code will be accepted. */
  invitesEnabled: boolean;
  reason?: string;
}

export async function registrationState(): Promise<RegistrationState> {
  const explicit = process.env.ALLOW_REGISTRATION;

  if (explicit !== undefined && !flag(explicit, true)) {
    return { open: false, invitesEnabled: false, reason: 'Registration is disabled on this instance.' };
  }
  if (flag(explicit, false)) return { open: true, invitesEnabled: true };

  const row = await one<{ n: string }>('select count(*)::text as n from users');
  if (Number(row?.n ?? 0) === 0) return { open: true, invitesEnabled: false };

  return {
    open: false,
    invitesEnabled: true,
    reason: 'This workspace is invite-only. Ask the owner for an invite code.',
  };
}

/* ── Invite codes ────────────────────────────────────────────────────── */

/** Unambiguous alphabet: no O/0, I/1, so a code can be read down a phone. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCode(): string {
  const bytes = randomBytes(12);
  const body = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export interface InviteRow {
  invite_id: string;
  code: string;
  label: string | null;
  email: string | null;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
}

/**
 * Validates a code and consumes one use, atomically.
 *
 * The guard lives in the UPDATE's WHERE clause rather than in a separate
 * SELECT, so two people redeeming the last use of the same code at the same
 * moment cannot both succeed — the second update matches no row.
 */
export async function redeemInvite(code: string, email: string): Promise<InviteRow> {
  const clean = code.trim();
  if (!clean) throw forbidden('An invite code is required to join this workspace.');

  const [row] = await sql<InviteRow>(
    `update invites
        set uses = uses + 1
      where lower(code) = lower($1)
        and revoked = false
        and uses < max_uses
        and (expires_at is null or expires_at > now())
        and (email is null or lower(email) = lower($2))
      returning invite_id, code, label, email, max_uses, uses, expires_at, revoked, created_at`,
    [clean, email],
  );

  if (!row) {
    // Deliberately one message for every failure mode: an outsider probing
    // codes should not learn whether one existed but was expired or used up.
    throw new HttpError(403, 'That invite code is not valid, has expired, or has already been used.', 'invalid_invite');
  }
  return row;
}

export async function assertCanRegister(email: string, inviteCode?: string): Promise<InviteRow | null> {
  const allowed = process.env.SINGLE_USER_EMAIL?.trim().toLowerCase();
  if (allowed && allowed !== email.trim().toLowerCase()) {
    throw forbidden('This instance is reserved for a single account.');
  }

  const state = await registrationState();
  if (state.open) return null;
  if (!state.invitesEnabled) throw forbidden(state.reason);

  return redeemInvite(inviteCode ?? '', email);
}
