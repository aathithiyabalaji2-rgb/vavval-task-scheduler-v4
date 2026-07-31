export type TaskCategory =
  | 'study' | 'assignment' | 'exam' | 'project' | 'personal'
  | 'meeting' | 'coding' | 'revision' | 'research' | 'other';

export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'archived';
export type RepeatRule = 'none' | 'daily' | 'weekly' | 'monthly';
export type UserRole = 'student' | 'admin';

export interface User {
  user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
  avatar_url?: string | null;
  institution?: string | null;
  timezone?: string;
  created_at?: string;
}

export interface Task {
  task_id: string;
  user_id: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;      // YYYY-MM-DD
  start_time: string | null;    // HH:MM
  end_time: string | null;      // HH:MM
  estimated_duration: number | null; // minutes
  reminder: number | null;      // minutes before start
  repeat_rule: RepeatRule;
  color: string;
  notes: string;
  attachment: string | null;
  progress: number;
  is_pinned: boolean;
  is_favorite: boolean;
  is_archived: boolean;
  is_deleted: boolean;
  deleted_at: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type TaskInput = Partial<
  Omit<Task, 'task_id' | 'user_id' | 'created_at' | 'updated_at' | 'sort_order' | 'deleted_at'>
> & { title: string };

export interface TaskQuery {
  scope?: 'active' | 'archived' | 'trash' | 'all';
  search?: string;
  category?: TaskCategory | 'all';
  priority?: TaskPriority | 'all';
  status?: TaskStatus | 'all';
  from?: string;
  to?: string;
  sort?: 'newest' | 'oldest' | 'due_date' | 'priority' | 'alphabetical' | 'updated';
  page?: number;
  limit?: number;
}

export interface ActivityEntry {
  activity_id: string;
  action: string;
  created_at: string;
  title: string | null;
  category: TaskCategory | null;
  color?: string | null;
  meta?: Record<string, unknown>;
}

export interface DashboardData {
  stats: {
    today: number; upcoming: number; overdue: number; completed: number;
    pending: number; in_progress: number; high_priority: number;
    assignments: number; projects: number; exams: number; total: number;
    study_minutes_today: number; study_minutes_week: number;
  };
  progress: { daily: number; weekly: number; monthly: number; completion: number };
  timeline: Task[];
  activeTask: Task | null;
  upcoming: Task[];
  activity: ActivityEntry[];
}

export interface AnalyticsData {
  range: number;
  trend: { date: string; completed: number; pending: number; minutes: number }[];
  byCategory: { name: string; value: number; completed: number }[];
  byPriority: { name: string; value: number; completed: number }[];
  byStatus: { name: string; value: number }[];
  totals: {
    total: number; completed: number; overdue: number;
    assignments_done: number; exams_total: number; exams_done: number; study_minutes: number;
  };
}

export interface HistoryData {
  tab: string;
  tasks: Task[];
  activity: ActivityEntry[];
}

/* ── Multi-user ─────────────────────────────────────────────────────── */

export interface ManagedUser {
  user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
  institution: string | null;
  is_suspended: boolean;
  last_login_at: string | null;
  created_at: string;
  /** Count only — one account never sees another's task contents. */
  task_count: number;
  is_owner: boolean;
}

export interface Invite {
  invite_id: string;
  code: string;
  label: string | null;
  email: string | null;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
  redeemed_by?: string | null;
}

export interface InviteInput {
  label?: string;
  email?: string;
  max_uses?: number;
  expires_in_days?: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: unknown };
}
