import { allow, badRequest, body, handler, HttpError, notFound, q } from '../_lib/http';
import { hasDb, logActivity, one, sql } from '../_lib/db';
import { requireUser } from '../_lib/auth';
import { parse, taskUpdateSchema } from '../_lib/validators';
import { TASK_COLUMNS } from '../_lib/columns';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default handler(async (req) => {
  allow(req, 'GET', 'PUT', 'PATCH', 'DELETE');
  const user = requireUser(req);
  if (!hasDb()) throw new HttpError(503, 'Database is not configured', 'db_unavailable');

  const id = q(req, 'id') ?? '';
  if (!UUID.test(id)) throw badRequest('Invalid task id');

  const existing = await one<{ updated_at: string } & Record<string, unknown>>(
    `select ${TASK_COLUMNS} from tasks where task_id = $1 and user_id = $2`,
    [id, user.user_id],
  );
  if (!existing) throw notFound('Task not found');

  if (req.method === 'GET') return { task: existing };

  // ── DELETE (soft by default, ?hard=true to purge) ───────────────────
  if (req.method === 'DELETE') {
    if (q(req, 'hard') === 'true') {
      await sql('delete from tasks where task_id = $1 and user_id = $2', [id, user.user_id]);
      await logActivity(user.user_id, null, 'deleted', { hard: true });
      return { deleted: true, hard: true };
    }
    const [row] = await sql(
      `update tasks set is_deleted = true, deleted_at = now()
       where task_id = $1 and user_id = $2 returning ${TASK_COLUMNS}`,
      [id, user.user_id],
    );
    await logActivity(user.user_id, id, 'deleted', {});
    return { task: row, deleted: true, undoable: true };
  }

  // ── PATCH actions (restore / archive / complete / pin / favourite) ──
  const payload = body<Record<string, unknown>>(req);
  const action = typeof payload.action === 'string' ? payload.action : null;

  if (action) {
    const map: Record<string, string> = {
      restore: `set is_deleted = false, deleted_at = null, is_archived = false`,
      archive: `set is_archived = true, status = 'archived'`,
      unarchive: `set is_archived = false, status = 'pending'`,
      complete: `set status = 'completed', progress = 100, completed_at = now()`,
      reopen: `set status = 'pending', progress = 0, completed_at = null`,
      pin: `set is_pinned = not is_pinned`,
      favorite: `set is_favorite = not is_favorite`,
      start: `set status = 'in_progress'`,
    };
    const set = map[action];
    if (!set) throw badRequest(`Unknown action "${action}"`);
    const [row] = await sql(
      `update tasks ${set} where task_id = $1 and user_id = $2 returning ${TASK_COLUMNS}`,
      [id, user.user_id],
    );
    await logActivity(user.user_id, id, action, {});
    return { task: row };
  }

  // ── UPDATE ──────────────────────────────────────────────────────────
  /**
   * Optimistic concurrency.
   *
   * Two devices on one account means a form can sit open on the phone while
   * the same task is edited on the laptop. Saving the stale form would silently
   * throw away the newer edit, so the client sends the updated_at it loaded
   * with and we refuse the write if the row has moved on since. The current
   * row travels back with the 409 so the UI can show what actually changed.
   */
  const expected = typeof payload.expected_updated_at === 'string' ? payload.expected_updated_at : null;
  if (expected && new Date(expected).getTime() !== new Date(existing.updated_at).getTime()) {
    throw new HttpError(
      409,
      'This task was changed on another device. Reload to see the latest version.',
      'stale_write',
      { task: existing },
    );
  }

  const patch = parse(taskUpdateSchema, payload);
  const casts: Record<string, string> = {
    category: '::task_category',
    priority: '::task_priority',
    status: '::task_status',
    repeat_rule: '::task_repeat',
  };
  const sets: string[] = [];
  const params: unknown[] = [id, user.user_id];
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    params.push(value === '' && (key === 'due_date' || key === 'start_time' || key === 'end_time') ? null : value);
    sets.push(`${key} = $${params.length}${casts[key] ?? ''}`);
  }
  if (patch.status === 'completed') sets.push('completed_at = now()', 'progress = 100');
  if (patch.status && patch.status !== 'completed') sets.push('completed_at = null');
  if (sets.length === 0) return { task: existing };

  const [row] = await sql(
    `update tasks set ${sets.join(', ')} where task_id = $1 and user_id = $2 returning ${TASK_COLUMNS}`,
    params,
  );
  await logActivity(user.user_id, id, patch.status === 'completed' ? 'completed' : 'updated', {});
  return { task: row };
});
