import { allow, handler, HttpError } from './_lib/http';
import { hasDb, sql } from './_lib/db';
import { requireUser } from './_lib/auth';
import { TASK_COLUMNS } from './_lib/columns';

/** GET /api/dashboard — counters, today's timeline, active task, recent activity. */
export default handler(async (req) => {
  allow(req, 'GET');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const [stats] = await sql<Record<string, string>>(
    `select
       count(*) filter (where status <> 'completed' and due_date = current_date)                    as today,
       count(*) filter (where status <> 'completed' and due_date > current_date)                    as upcoming,
       count(*) filter (where status <> 'completed' and due_date < current_date)                    as overdue,
       count(*) filter (where status = 'completed')                                                 as completed,
       count(*) filter (where status = 'pending')                                                   as pending,
       count(*) filter (where status = 'in_progress')                                               as in_progress,
       count(*) filter (where priority = 'high' and status <> 'completed')                          as high_priority,
       count(*) filter (where category = 'assignment' and status <> 'completed')                    as assignments,
       count(*) filter (where category = 'project' and status <> 'completed')                       as projects,
       count(*) filter (where category = 'exam' and status <> 'completed')                          as exams,
       count(*)                                                                                     as total,
       coalesce(sum(estimated_duration) filter (where status = 'completed' and completed_at >= current_date), 0) as study_minutes_today,
       coalesce(sum(estimated_duration) filter (where status = 'completed' and completed_at >= current_date - interval '7 days'), 0) as study_minutes_week
     from tasks
     where user_id = $1 and is_deleted = false and is_archived = false`,
    [user.user_id],
  );

  const progress = await sql<Record<string, string>>(
    `select
       count(*) filter (where due_date = current_date)                                as day_total,
       count(*) filter (where due_date = current_date and status = 'completed')       as day_done,
       count(*) filter (where due_date >= date_trunc('week', current_date)::date)     as week_total,
       count(*) filter (where due_date >= date_trunc('week', current_date)::date and status = 'completed') as week_done,
       count(*) filter (where due_date >= date_trunc('month', current_date)::date)    as month_total,
       count(*) filter (where due_date >= date_trunc('month', current_date)::date and status = 'completed') as month_done
     from tasks where user_id = $1 and is_deleted = false and is_archived = false`,
    [user.user_id],
  );

  const timeline = await sql(
    `select ${TASK_COLUMNS} from tasks
     where user_id = $1 and is_deleted = false and is_archived = false and due_date = current_date
     order by start_time asc nulls last, created_at asc`,
    [user.user_id],
  );

  const activeTask = await sql(
    `select ${TASK_COLUMNS} from tasks
     where user_id = $1 and is_deleted = false and status = 'in_progress'
     order by updated_at desc limit 1`,
    [user.user_id],
  );

  const upcoming = await sql(
    `select ${TASK_COLUMNS} from tasks
     where user_id = $1 and is_deleted = false and is_archived = false
       and status <> 'completed' and due_date >= current_date
     order by due_date asc, start_time asc nulls last limit 6`,
    [user.user_id],
  );

  const activity = await sql(
    `select a.activity_id, a.action, a.created_at, a.meta, t.title, t.category, t.color
     from task_activity a left join tasks t on t.task_id = a.task_id
     where a.user_id = $1 order by a.created_at desc limit 12`,
    [user.user_id],
  );

  const pct = (done: string, total: string) =>
    Number(total) === 0 ? 0 : Math.round((Number(done) / Number(total)) * 100);

  const p = progress[0];
  return {
    stats: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, Number(v)])),
    progress: {
      daily: pct(p.day_done, p.day_total),
      weekly: pct(p.week_done, p.week_total),
      monthly: pct(p.month_done, p.month_total),
      completion: pct(stats.completed, stats.total),
    },
    timeline,
    activeTask: activeTask[0] ?? null,
    upcoming,
    activity,
  };
});
