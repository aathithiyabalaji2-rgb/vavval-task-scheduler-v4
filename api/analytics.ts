import { allow, handler, HttpError, q } from './_lib/http';
import { hasDb, sql } from './_lib/db';
import { requireUser } from './_lib/auth';

/** GET /api/analytics?range=7|30|90 — chart-ready series. */
export default handler(async (req) => {
  allow(req, 'GET');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const range = Math.min(Math.max(Number(q(req, 'range') ?? 30), 7), 365);

  const trend = await sql(
    `with days as (
        select generate_series(current_date - ($2::int - 1), current_date, interval '1 day')::date as day
     )
     select to_char(d.day,'YYYY-MM-DD') as date,
            count(t.task_id) filter (where t.status = 'completed')                    as completed,
            count(t.task_id) filter (where t.status <> 'completed')                   as pending,
            coalesce(sum(t.estimated_duration) filter (where t.status = 'completed'),0) as minutes
     from days d
     left join tasks t
       on t.user_id = $1 and t.is_deleted = false and t.due_date = d.day
     group by d.day order by d.day`,
    [user.user_id, range],
  );

  const byCategory = await sql(
    `select category::text as name, count(*) as value,
            count(*) filter (where status = 'completed') as completed
     from tasks where user_id = $1 and is_deleted = false
     group by category order by count(*) desc`,
    [user.user_id],
  );

  const byPriority = await sql(
    `select priority::text as name, count(*) as value,
            count(*) filter (where status = 'completed') as completed
     from tasks where user_id = $1 and is_deleted = false group by priority`,
    [user.user_id],
  );

  const byStatus = await sql(
    `select status::text as name, count(*) as value
     from tasks where user_id = $1 and is_deleted = false group by status`,
    [user.user_id],
  );

  const [totals] = await sql<Record<string, string>>(
    `select count(*) as total,
            count(*) filter (where status = 'completed') as completed,
            count(*) filter (where status <> 'completed' and due_date < current_date) as overdue,
            count(*) filter (where category = 'assignment' and status = 'completed') as assignments_done,
            count(*) filter (where category = 'exam') as exams_total,
            count(*) filter (where category = 'exam' and status = 'completed') as exams_done,
            coalesce(sum(estimated_duration) filter (where status = 'completed'),0) as study_minutes
     from tasks where user_id = $1 and is_deleted = false`,
    [user.user_id],
  );

  const num = (r: Record<string, unknown>[]) =>
    r.map((x) => ({ ...x, value: Number(x.value), completed: Number(x.completed ?? 0) }));

  return {
    range,
    trend: trend.map((t) => ({
      date: t.date,
      completed: Number(t.completed),
      pending: Number(t.pending),
      minutes: Number(t.minutes),
    })),
    byCategory: num(byCategory),
    byPriority: num(byPriority),
    byStatus: num(byStatus),
    totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, Number(v)])),
  };
});
