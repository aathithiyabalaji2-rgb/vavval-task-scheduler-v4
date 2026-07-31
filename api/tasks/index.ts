import { allow, badRequest, body, handler, HttpError, q, rateLimit } from '../_lib/http';
import { hasDb, logActivity, sql } from '../_lib/db';
import { requireUser } from '../_lib/auth';
import { CATEGORIES, PRIORITIES, STATUSES, parse, taskCreateSchema } from '../_lib/validators';
import { TASK_COLUMNS } from '../_lib/columns';

const SORTS: Record<string, string> = {
  newest: 'created_at desc',
  oldest: 'created_at asc',
  due_date: 'due_date asc nulls last, start_time asc nulls last',
  priority: `case priority when 'high' then 0 when 'medium' then 1 else 2 end asc, due_date asc nulls last`,
  alphabetical: 'lower(title) asc',
  updated: 'updated_at desc',
};

export default handler(async (req) => {
  allow(req, 'GET', 'POST', 'DELETE');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  // ── LIST ────────────────────────────────────────────────────────────
  if (req.method === 'GET') {
    const where: string[] = ['user_id = $1'];
    const params: unknown[] = [user.user_id];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      where.push(clause.replace('?', `$${params.length}`));
    };

    const scope = q(req, 'scope') ?? 'active'; // active | archived | trash | all
    if (scope === 'active') where.push('is_deleted = false and is_archived = false');
    else if (scope === 'archived') where.push('is_deleted = false and is_archived = true');
    else if (scope === 'trash') where.push('is_deleted = true');

    const search = q(req, 'search')?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      where.push(`(title ilike ${p} or description ilike ${p} or notes ilike ${p})`);
    }

    const category = q(req, 'category');
    if (category && category !== 'all') {
      if (!CATEGORIES.includes(category as never)) throw badRequest('Unknown category');
      add('category = ?::task_category', category);
    }
    const priority = q(req, 'priority');
    if (priority && priority !== 'all') {
      if (!PRIORITIES.includes(priority as never)) throw badRequest('Unknown priority');
      add('priority = ?::task_priority', priority);
    }
    const status = q(req, 'status');
    if (status && status !== 'all') {
      if (!STATUSES.includes(status as never)) throw badRequest('Unknown status');
      add('status = ?::task_status', status);
    }
    const from = q(req, 'from');
    if (from) add('due_date >= ?::date', from);
    const to = q(req, 'to');
    if (to) add('due_date <= ?::date', to);

    const sort = SORTS[q(req, 'sort') ?? 'due_date'] ?? SORTS.due_date;
    const limit = Math.min(Math.max(Number(q(req, 'limit') ?? 200), 1), 500);
    const page = Math.max(Number(q(req, 'page') ?? 1), 1);
    const offset = (page - 1) * limit;

    const clause = where.join(' and ');
    const rows = await sql(
      `select ${TASK_COLUMNS} from tasks where ${clause}
       order by is_pinned desc, ${sort}
       limit ${limit} offset ${offset}`,
      params,
    );
    const [{ count }] = await sql<{ count: string }>(
      `select count(*)::text as count from tasks where ${clause}`,
      params,
    );
    return { tasks: rows, total: Number(count), page, limit };
  }

  // ── BULK DELETE ─────────────────────────────────────────────────────
  if (req.method === 'DELETE') {
    const { ids, mode = 'soft' } = body<{ ids?: string[]; mode?: 'soft' | 'hard' | 'completed' }>(req);

    if (mode === 'completed') {
      const rows = await sql(
        `update tasks set is_deleted = true, deleted_at = now()
         where user_id = $1 and status = 'completed' and is_deleted = false returning task_id`,
        [user.user_id],
      );
      await logActivity(user.user_id, null, 'deleted', { bulk: rows.length, mode });
      return { deleted: rows.length };
    }

    if (!Array.isArray(ids) || ids.length === 0) throw badRequest('Provide an array of task ids');
    const rows =
      mode === 'hard'
        ? await sql('delete from tasks where user_id = $1 and task_id = any($2::uuid[]) returning task_id', [
            user.user_id,
            ids,
          ])
        : await sql(
            `update tasks set is_deleted = true, deleted_at = now()
             where user_id = $1 and task_id = any($2::uuid[]) returning task_id`,
            [user.user_id, ids],
          );
    await logActivity(user.user_id, null, 'deleted', { bulk: rows.length, mode });
    return { deleted: rows.length };
  }

  // ── CREATE ──────────────────────────────────────────────────────────
  rateLimit(req, 90, 60_000);
  const t = parse(taskCreateSchema, body(req));
  const [row] = await sql(
    `insert into tasks (
       user_id, title, description, category, priority, status, due_date, start_time, end_time,
       estimated_duration, reminder, repeat_rule, color, notes, attachment, progress, is_pinned, is_favorite,
       completed_at
     ) values (
       $1,$2,$3,$4::task_category,$5::task_priority,$6::task_status,$7,$8,$9,
       $10,$11,$12::task_repeat,$13,$14,$15,$16,$17,$18,
       case when $6 = 'completed' then now() else null end
     ) returning ${TASK_COLUMNS}`,
    [
      user.user_id, t.title, t.description, t.category, t.priority, t.status,
      t.due_date || null, t.start_time || null, t.end_time || null,
      t.estimated_duration ?? null, t.reminder ?? null, t.repeat_rule, t.color, t.notes,
      t.attachment ?? null, t.progress, t.is_pinned, t.is_favorite,
    ],
  );
  await logActivity(user.user_id, row.task_id as string, 'created', { title: t.title });
  return { task: row };
});
