import { allow, handler, HttpError, q } from './_lib/http';
import { hasDb, sql } from './_lib/db';
import { requireUser } from './_lib/auth';
import { TASK_COLUMNS } from './_lib/columns';

/** GET /api/history?tab=completed|archived|trash|updated|created */
export default handler(async (req) => {
  allow(req, 'GET');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const tab = q(req, 'tab') ?? 'completed';
  const limit = Math.min(Math.max(Number(q(req, 'limit') ?? 100), 1), 500);

  const clauses: Record<string, { where: string; order: string }> = {
    completed: { where: `status = 'completed' and is_deleted = false`, order: 'completed_at desc nulls last' },
    archived: { where: `is_archived = true and is_deleted = false`, order: 'updated_at desc' },
    trash: { where: `is_deleted = true`, order: 'deleted_at desc' },
    updated: { where: `is_deleted = false`, order: 'updated_at desc' },
    created: { where: `is_deleted = false`, order: 'created_at desc' },
  };
  const c = clauses[tab] ?? clauses.completed;

  const tasks = await sql(
    `select ${TASK_COLUMNS} from tasks where user_id = $1 and ${c.where} order by ${c.order} limit ${limit}`,
    [user.user_id],
  );

  const activity = await sql(
    `select a.activity_id, a.action, a.created_at, a.meta, t.title, t.category
     from task_activity a left join tasks t on t.task_id = a.task_id
     where a.user_id = $1 order by a.created_at desc limit 50`,
    [user.user_id],
  );

  return { tab, tasks, activity };
});
