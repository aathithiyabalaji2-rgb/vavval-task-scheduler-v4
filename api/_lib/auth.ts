import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { VercelRequest } from '@vercel/node';
import { unauthorized } from './http';

export interface AuthUser {
  user_id: string;
  email: string;
  full_name: string;
  role: 'student' | 'admin';
}

const secret = (): string => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error('JWT_SECRET is missing or too short');
  return s;
};

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

export function signToken(user: AuthUser, remember = false): string {
  return jwt.sign(
    { sub: user.user_id, email: user.email, name: user.full_name, role: user.role },
    secret(),
    { expiresIn: remember ? '30d' : (process.env.JWT_EXPIRES_IN || '7d') } as jwt.SignOptions,
  );
}

export function readToken(req: VercelRequest): string | null {
  const header = req.headers.authorization || '';
  if (header.toLowerCase().startsWith('bearer ')) return header.slice(7).trim();
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/(?:^|;\s*)vavval_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function requireUser(req: VercelRequest): AuthUser {
  const token = readToken(req);
  if (!token) throw unauthorized();
  try {
    const p = jwt.verify(token, secret()) as jwt.JwtPayload;
    return {
      user_id: String(p.sub),
      email: String(p.email),
      full_name: String(p.name ?? ''),
      role: (p.role as 'student' | 'admin') ?? 'student',
    };
  } catch {
    throw unauthorized('Session expired, please sign in again');
  }
}

export const authCookie = (token: string, remember: boolean) =>
  [
    `vavval_token=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Secure',
    `Max-Age=${remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7}`,
  ].join('; ');

export const clearCookie = 'vavval_token=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0';
