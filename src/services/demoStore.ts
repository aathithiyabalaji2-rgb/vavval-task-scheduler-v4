/**
 * Offline demo store.
 *
 * Used only when no API/database is reachable (e.g. `npm run dev` before you have
 * provisioned Supabase). It keeps the entire module explorable with realistic data.
 * Real deployments always hit the serverless API + Postgres — see services/api.ts.
 */
import { addDays, format, subDays } from 'date-fns';
import type {
  ActivityEntry, AnalyticsData, DashboardData, HistoryData, Task, TaskCategory, TaskInput,
  TaskPriority, TaskQuery, User,
} from '@/types';

const KEY = 'vavval.demo.v1';
const iso = (d: Date) => format(d, 'yyyy-MM-dd');
const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `demo-${Math.random().toString(36).slice(2)}-${Date.now()}`;

const DEMO_USER: User = {
  user_id: 'demo-user',
  full_name: 'Demo Student',
  email: 'demo@vavval.so',
  role: 'student',
  institution: 'VAVVAL Institute of Technology',
  created_at: new Date().toISOString(),
};

type Activity = ActivityEntry;
interface DemoDB { tasks: Task[]; activity: Activity[]; user: User }

const blank = (over: Partial<Task>): Task => ({
  task_id: uid(),
  user_id: DEMO_USER.user_id,
  title: 'Untitled task',
  description: '',
  category: 'study',
  priority: 'medium',
  status: 'pending',
  due_date: iso(new Date()),
  start_time: null,
  end_time: null,
  estimated_duration: 60,
  reminder: 15,
  repeat_rule: 'none',
  color: '#8B5CF6',
  notes: '',
  attachment: null,
  progress: 0,
  is_pinned: false,
  is_favorite: false,
  is_archived: false,
  is_deleted: false,
  deleted_at: null,
  completed_at: null,
  sort_order: 0,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
});

function seed(): DemoDB {
  const t = new Date();
  const tasks: Task[] = [
    blank({ title: 'Data Structures — Graph traversal revision', category: 'revision', priority: 'high', due_date: iso(t), start_time: '08:30', end_time: '10:00', estimated_duration: 90, status: 'in_progress', progress: 45, color: '#F472B6', is_pinned: true, description: 'BFS, DFS, topological sort. Solve 6 problems from the sheet.' }),
    blank({ title: 'Operating Systems assignment — Scheduling algorithms', category: 'assignment', priority: 'high', due_date: iso(t), start_time: '11:00', end_time: '12:30', estimated_duration: 90, color: '#60A5FA', description: 'Implement SJF and Round Robin with Gantt output.' }),
    blank({ title: 'Team sync — Capstone project', category: 'meeting', priority: 'medium', due_date: iso(t), start_time: '15:00', end_time: '15:45', estimated_duration: 45, color: '#06B6D4' }),
    blank({ title: 'React module — build the scheduler UI', category: 'coding', priority: 'medium', due_date: iso(t), start_time: '17:00', end_time: '19:00', estimated_duration: 120, color: '#A78BFA', is_favorite: true }),
    blank({ title: 'DBMS unit 4 — normalization', category: 'study', priority: 'medium', due_date: iso(addDays(t, 1)), start_time: '09:00', estimated_duration: 75 }),
    blank({ title: 'Machine Learning mid-term exam', category: 'exam', priority: 'high', due_date: iso(addDays(t, 3)), start_time: '10:00', end_time: '13:00', estimated_duration: 180, color: '#EF4444' }),
    blank({ title: 'Literature review — federated learning', category: 'research', priority: 'low', due_date: iso(addDays(t, 5)), estimated_duration: 120, color: '#34D399' }),
    blank({ title: 'Capstone project — API integration', category: 'project', priority: 'high', due_date: iso(addDays(t, 6)), estimated_duration: 240, color: '#F9A826', progress: 30, status: 'in_progress' }),
    blank({ title: 'Gym + evening walk', category: 'personal', priority: 'low', due_date: iso(addDays(t, 1)), start_time: '18:30', estimated_duration: 60, color: '#22C55E' }),
    blank({ title: 'Compiler Design lab record', category: 'assignment', priority: 'medium', due_date: iso(subDays(t, 2)), estimated_duration: 60, color: '#60A5FA' }),
    blank({ title: 'Discrete Maths problem set', category: 'study', priority: 'medium', due_date: iso(subDays(t, 1)), estimated_duration: 90 }),
    ...Array.from({ length: 9 }, (_, i) =>
      blank({
        title: [
          'Networks unit 2 revision', 'Java OOP practice', 'Physics tutorial sheet',
          'English presentation draft', 'Algorithms — DP problems', 'Cloud lab exercise',
          'Statistics assignment', 'Web tech quiz prep', 'Portfolio site update',
        ][i],
        category: (['study', 'coding', 'study', 'personal', 'revision', 'project', 'assignment', 'exam', 'coding'] as TaskCategory[])[i],
        priority: (['medium', 'low', 'high', 'low', 'high', 'medium', 'high', 'medium', 'low'] as TaskPriority[])[i],
        status: 'completed',
        progress: 100,
        due_date: iso(subDays(t, i + 1)),
        estimated_duration: 45 + i * 15,
        completed_at: subDays(t, i + 1).toISOString(),
      }),
    ),
    blank({ title: 'Old semester notes cleanup', category: 'other', status: 'archived', is_archived: true, due_date: iso(subDays(t, 20)) }),
  ];

  const activity: Activity[] = tasks.slice(0, 10).map((task, i) => ({
    activity_id: uid(),
    action: task.status === 'completed' ? 'completed' : i % 3 === 0 ? 'updated' : 'created',
    created_at: subDays(t, i % 5).toISOString(),
    title: task.title,
    category: task.category,
  }));

  return { tasks, activity, user: DEMO_USER };
}

function read(): DemoDB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoDB;
  } catch {
    /* corrupted -> reseed */
  }
  const fresh = seed();
  write(fresh);
  return fresh;
}

function write(db: DemoDB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* quota — demo data is disposable */
  }
}

const log = (db: DemoDB, task: Task | null, action: string) => {
  db.activity.unshift({
    activity_id: uid(),
    action,
    created_at: new Date().toISOString(),
    title: task?.title ?? null,
    category: task?.category ?? null,
  });
  db.activity = db.activity.slice(0, 40);
};

const pause = <T,>(value: T, ms = 180): Promise<T> => new Promise((r) => setTimeout(() => r(value), ms));

export const demoStore = {
  reset() {
    localStorage.removeItem(KEY);
    return read();
  },

  me: () => pause(read().user),

  async listTasks(query: TaskQuery = {}) {
    const db = read();
    const scope = query.scope ?? 'active';
    let rows = db.tasks.filter((t) => {
      if (scope === 'active') return !t.is_deleted && !t.is_archived;
      if (scope === 'archived') return !t.is_deleted && t.is_archived;
      if (scope === 'trash') return t.is_deleted;
      return true;
    });

    if (query.search) {
      const q = query.search.toLowerCase();
      rows = rows.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q),
      );
    }
    if (query.category && query.category !== 'all') rows = rows.filter((t) => t.category === query.category);
    if (query.priority && query.priority !== 'all') rows = rows.filter((t) => t.priority === query.priority);
    if (query.status && query.status !== 'all') rows = rows.filter((t) => t.status === query.status);
    if (query.from) rows = rows.filter((t) => !t.due_date || t.due_date >= query.from!);
    if (query.to) rows = rows.filter((t) => !t.due_date || t.due_date <= query.to!);

    const rank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    const sorters: Record<string, (a: Task, b: Task) => number> = {
      newest: (a, b) => b.created_at.localeCompare(a.created_at),
      oldest: (a, b) => a.created_at.localeCompare(b.created_at),
      due_date: (a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'),
      priority: (a, b) => rank[a.priority] - rank[b.priority],
      alphabetical: (a, b) => a.title.localeCompare(b.title),
      updated: (a, b) => b.updated_at.localeCompare(a.updated_at),
    };
    rows = [...rows].sort(sorters[query.sort ?? 'due_date'] ?? sorters.due_date);
    rows.sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));

    return pause({ tasks: rows, total: rows.length, page: 1, limit: rows.length });
  },

  async createTask(input: TaskInput) {
    const db = read();
    const task = blank({ ...input, status: input.status ?? 'pending' });
    if (task.status === 'completed') {
      task.completed_at = new Date().toISOString();
      task.progress = 100;
    }
    db.tasks.unshift(task);
    log(db, task, 'created');
    write(db);
    return pause(task);
  },

  async updateTask(id: string, patch: Partial<Task>) {
    const db = read();
    const i = db.tasks.findIndex((t) => t.task_id === id);
    if (i < 0) throw new Error('Task not found');
    const next: Task = { ...db.tasks[i], ...patch, updated_at: new Date().toISOString() };
    if (patch.status === 'completed') {
      next.completed_at = new Date().toISOString();
      next.progress = 100;
    } else if (patch.status) {
      next.completed_at = null;
    }
    db.tasks[i] = next;
    log(db, next, patch.status === 'completed' ? 'completed' : 'updated');
    write(db);
    return pause(next);
  },

  async action(id: string, action: string) {
    const db = read();
    const i = db.tasks.findIndex((t) => t.task_id === id);
    if (i < 0) throw new Error('Task not found');
    const t = { ...db.tasks[i] };
    const now = new Date().toISOString();
    switch (action) {
      case 'complete': t.status = 'completed'; t.progress = 100; t.completed_at = now; break;
      case 'reopen': t.status = 'pending'; t.progress = 0; t.completed_at = null; break;
      case 'start': t.status = 'in_progress'; break;
      case 'archive': t.is_archived = true; t.status = 'archived'; break;
      case 'unarchive': t.is_archived = false; t.status = 'pending'; break;
      case 'restore': t.is_deleted = false; t.deleted_at = null; t.is_archived = false; break;
      case 'pin': t.is_pinned = !t.is_pinned; break;
      case 'favorite': t.is_favorite = !t.is_favorite; break;
      default: break;
    }
    t.updated_at = now;
    db.tasks[i] = t;
    log(db, t, action);
    write(db);
    return pause(t);
  },

  async deleteTask(id: string, hard = false) {
    const db = read();
    const i = db.tasks.findIndex((t) => t.task_id === id);
    if (i < 0) return pause(true);
    const task = db.tasks[i];
    if (hard) db.tasks.splice(i, 1);
    else db.tasks[i] = { ...task, is_deleted: true, deleted_at: new Date().toISOString() };
    log(db, task, 'deleted');
    write(db);
    return pause(true);
  },

  async bulkDelete(ids: string[], mode: 'soft' | 'hard' | 'completed' = 'soft') {
    const db = read();
    let count = 0;
    if (mode === 'completed') {
      db.tasks = db.tasks.map((t) => {
        if (t.status === 'completed' && !t.is_deleted) {
          count += 1;
          return { ...t, is_deleted: true, deleted_at: new Date().toISOString() };
        }
        return t;
      });
    } else if (mode === 'hard') {
      const before = db.tasks.length;
      db.tasks = db.tasks.filter((t) => !ids.includes(t.task_id));
      count = before - db.tasks.length;
    } else {
      db.tasks = db.tasks.map((t) => {
        if (ids.includes(t.task_id)) {
          count += 1;
          return { ...t, is_deleted: true, deleted_at: new Date().toISOString() };
        }
        return t;
      });
    }
    log(db, null, 'deleted');
    write(db);
    return pause({ deleted: count });
  },

  async dashboard(): Promise<DashboardData> {
    const db = read();
    const live = db.tasks.filter((t) => !t.is_deleted && !t.is_archived);
    const today = iso(new Date());
    const open = (t: Task) => t.status !== 'completed';

    const count = (fn: (t: Task) => boolean) => live.filter(fn).length;
    const stats = {
      today: count((t) => open(t) && t.due_date === today),
      upcoming: count((t) => open(t) && !!t.due_date && t.due_date > today),
      overdue: count((t) => open(t) && !!t.due_date && t.due_date < today),
      completed: count((t) => t.status === 'completed'),
      pending: count((t) => t.status === 'pending'),
      in_progress: count((t) => t.status === 'in_progress'),
      high_priority: count((t) => open(t) && t.priority === 'high'),
      assignments: count((t) => open(t) && t.category === 'assignment'),
      projects: count((t) => open(t) && t.category === 'project'),
      exams: count((t) => open(t) && t.category === 'exam'),
      total: live.length,
      study_minutes_today: live
        .filter((t) => t.status === 'completed' && t.completed_at?.slice(0, 10) === today)
        .reduce((s, t) => s + (t.estimated_duration ?? 0), 0),
      study_minutes_week: live
        .filter((t) => t.status === 'completed' && t.completed_at && t.completed_at >= subDays(new Date(), 7).toISOString())
        .reduce((s, t) => s + (t.estimated_duration ?? 0), 0),
    };

    const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100));
    const dayTasks = live.filter((t) => t.due_date === today);
    const weekStart = iso(subDays(new Date(), 6));
    const weekTasks = live.filter((t) => t.due_date && t.due_date >= weekStart);
    const monthTasks = live.filter((t) => t.due_date && t.due_date >= today.slice(0, 8) + '01');

    return pause({
      stats,
      progress: {
        daily: pct(dayTasks.filter((t) => t.status === 'completed').length, dayTasks.length),
        weekly: pct(weekTasks.filter((t) => t.status === 'completed').length, weekTasks.length),
        monthly: pct(monthTasks.filter((t) => t.status === 'completed').length, monthTasks.length),
        completion: pct(stats.completed, live.length),
      },
      timeline: live
        .filter((t) => t.due_date === today)
        .sort((a, b) => (a.start_time ?? '99').localeCompare(b.start_time ?? '99')),
      activeTask: live.find((t) => t.status === 'in_progress') ?? null,
      upcoming: live
        .filter((t) => open(t) && !!t.due_date && t.due_date >= today)
        .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
        .slice(0, 6),
      activity: db.activity.slice(0, 12).map((a) => ({ ...a, color: null })),
    });
  },

  async analytics(range = 30): Promise<AnalyticsData> {
    const db = read();
    const live = db.tasks.filter((t) => !t.is_deleted);
    const trend = Array.from({ length: range }, (_, i) => {
      const day = iso(subDays(new Date(), range - 1 - i));
      const dayTasks = live.filter((t) => t.due_date === day);
      return {
        date: day,
        completed: dayTasks.filter((t) => t.status === 'completed').length,
        pending: dayTasks.filter((t) => t.status !== 'completed').length,
        minutes: dayTasks
          .filter((t) => t.status === 'completed')
          .reduce((s, t) => s + (t.estimated_duration ?? 0), 0),
      };
    });

    const group = <K extends keyof Task>(key: K) => {
      const map = new Map<string, { name: string; value: number; completed: number }>();
      live.forEach((t) => {
        const k = String(t[key]);
        const cur = map.get(k) ?? { name: k, value: 0, completed: 0 };
        cur.value += 1;
        if (t.status === 'completed') cur.completed += 1;
        map.set(k, cur);
      });
      return [...map.values()].sort((a, b) => b.value - a.value);
    };

    const today = iso(new Date());
    return pause({
      range,
      trend,
      byCategory: group('category'),
      byPriority: group('priority'),
      byStatus: group('status').map(({ name, value }) => ({ name, value })),
      totals: {
        total: live.length,
        completed: live.filter((t) => t.status === 'completed').length,
        overdue: live.filter((t) => t.status !== 'completed' && t.due_date && t.due_date < today).length,
        assignments_done: live.filter((t) => t.category === 'assignment' && t.status === 'completed').length,
        exams_total: live.filter((t) => t.category === 'exam').length,
        exams_done: live.filter((t) => t.category === 'exam' && t.status === 'completed').length,
        study_minutes: live
          .filter((t) => t.status === 'completed')
          .reduce((s, t) => s + (t.estimated_duration ?? 0), 0),
      },
    });
  },

  async history(tab = 'completed'): Promise<HistoryData> {
    const db = read();
    const filters: Record<string, (t: Task) => boolean> = {
      completed: (t) => t.status === 'completed' && !t.is_deleted,
      archived: (t) => t.is_archived && !t.is_deleted,
      trash: (t) => t.is_deleted,
      updated: (t) => !t.is_deleted,
      created: (t) => !t.is_deleted,
    };
    const sorters: Record<string, (a: Task, b: Task) => number> = {
      completed: (a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''),
      archived: (a, b) => b.updated_at.localeCompare(a.updated_at),
      trash: (a, b) => (b.deleted_at ?? '').localeCompare(a.deleted_at ?? ''),
      updated: (a, b) => b.updated_at.localeCompare(a.updated_at),
      created: (a, b) => b.created_at.localeCompare(a.created_at),
    };
    const tasks = db.tasks.filter(filters[tab] ?? filters.completed).sort(sorters[tab] ?? sorters.completed);
    return pause({ tab, tasks, activity: db.activity.slice(0, 50) } as HistoryData);
  },
};

export { DEMO_USER };
