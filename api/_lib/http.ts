import type { VercelRequest, VercelResponse } from '@vercel/node';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'error',
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (m: string, d?: unknown) => new HttpError(400, m, 'bad_request', d);
export const unauthorized = (m = 'Authentication required') => new HttpError(401, m, 'unauthorized');
export const forbidden = (m = 'Not allowed') => new HttpError(403, m, 'forbidden');
export const notFound = (m = 'Not found') => new HttpError(404, m, 'not_found');
export const tooMany = (m = 'Too many requests, slow down') => new HttpError(429, m, 'rate_limited');

/** Security headers + CORS. CORS_ORIGINS is a comma separated allow-list. */
export function applySecurity(req: VercelRequest, res: VercelResponse) {
  const allow = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = (req.headers.origin as string) || '';
  if (allow.length === 0) {
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (allow.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Cache-Control', 'no-store');
}

/** Best effort in-memory limiter (per warm lambda instance). */
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: VercelRequest, max = 60, windowMs = 60_000) {
  const ip =
    ((req.headers['x-forwarded-for'] as string) || '').split(',')[0].trim() ||
    (req.socket?.remoteAddress ?? 'unknown');
  const key = `${ip}:${req.url?.split('?')[0]}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return;
  }
  b.n += 1;
  if (b.n > max) throw tooMany();
}

export function body<T = Record<string, unknown>>(req: VercelRequest): T {
  const raw = req.body;
  if (!raw) return {} as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw badRequest('Malformed JSON body');
    }
  }
  return raw as T;
}

export const q = (req: VercelRequest, key: string): string | undefined => {
  const v = req.query?.[key];
  return Array.isArray(v) ? v[0] : (v as string | undefined);
};

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown;

/** Wraps a handler with CORS, preflight, error mapping and JSON serialisation. */
export function handler(fn: Handler) {
  return async (req: VercelRequest, res: VercelResponse) => {
    applySecurity(req, res);
    if (req.method === 'OPTIONS') return res.status(204).end();
    try {
      const out = await fn(req, res);
      if (res.writableEnded) return;
      return res.status(200).json({ success: true, data: out ?? null });
    } catch (err) {
      const e = err as HttpError;
      const status = e instanceof HttpError ? e.status : 500;
      if (status >= 500) console.error('[api]', req.method, req.url, err);
      return res.status(status).json({
        success: false,
        error: {
          code: e instanceof HttpError ? e.code : 'internal_error',
          message: status >= 500 ? 'Something went wrong on our side.' : e.message,
          details: e instanceof HttpError ? e.details : undefined,
        },
      });
    }
  };
}

export function allow(req: VercelRequest, ...methods: string[]) {
  if (!methods.includes(req.method || '')) {
    throw new HttpError(405, `Method ${req.method} not allowed`, 'method_not_allowed');
  }
}
