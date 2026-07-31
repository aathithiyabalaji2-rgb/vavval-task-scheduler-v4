/** Canonical task projection — dates/times are serialised as strings for the client. */
export const TASK_COLUMNS = `
  task_id, user_id, title, description, category, priority, status,
  to_char(due_date,'YYYY-MM-DD') as due_date,
  to_char(start_time,'HH24:MI')  as start_time,
  to_char(end_time,'HH24:MI')    as end_time,
  estimated_duration, reminder, repeat_rule, color, notes, attachment,
  progress, is_pinned, is_favorite, is_archived, is_deleted,
  deleted_at, completed_at, sort_order, created_at, updated_at`;
