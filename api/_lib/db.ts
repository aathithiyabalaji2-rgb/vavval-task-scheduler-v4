import { Pool, type QueryResultRow } from 'pg';

let pool: Pool | null = null;

export const hasDb = (): boolean => Boolean(process.env.DATABASE_URL);

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Supabase / Neon require TLS; their chain is not in the lambda trust store.
      ssl: { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
    pool.on('error', (e) => console.error('[pg pool]', e.message));
  }
  return pool;
}

/** Parameterised query — never interpolate user input into SQL. */
export async function sql<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const { rows } = await getPool().query<T>(text, params as never[]);
  return rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await sql<T>(text, params);
  return rows[0] ?? null;
}

export async function logActivity(userId: string, taskId: string | null, action: string, meta: unknown = {}) {
  try {
    await sql('insert into task_activity (user_id, task_id, action, meta) values ($1,$2,$3,$4)', [
      userId,
      taskId,
      action,
      JSON.stringify(meta),
    ]);
  } catch {
    /* activity logging must never break a request */
  }
}
