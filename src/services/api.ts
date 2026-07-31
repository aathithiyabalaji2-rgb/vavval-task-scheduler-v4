import type {
  AnalyticsData, DashboardData, HistoryData, Invite, InviteInput, ManagedUser,
  Task, TaskInput, TaskQuery, User,
} from '@/types';
import { ApiError, qs, request, tokenStore } from './http';
import { DEMO_USER, demoStore } from './demoStore';

/**
 * Runtime mode resolution
 * ───────────────────────
 * live → serverless API + Postgres (production).
 * demo → local seeded store, so the module is fully explorable before the
 *        database is provisioned. Never used when /api/health reports db: true.
 */
export type Mode = 'live' | 'demo' | 'unknown';

const FORCED_DEMO = String(import.meta.env.VITE_DEMO_MODE) === 'true';
let mode: Mode = FORCED_DEMO ? 'demo' : 'unknown';
let probe: Promise<Mode> | null = null;

export const getMode = () => mode;
export const isDemo = () => mode === 'demo';

/** How this deployment handles new sign-ups. */
let registration: { open: boolean; invites: boolean } = { open: true, invites: false };
export const getRegistration = () => registration;

export async function resolveMode(): Promise<Mode> {
  if (FORCED_DEMO) return (mode = 'demo');
  if (mode !== 'unknown') return mode;
  if (!probe) {
    probe = request<{
      db: boolean; auth: boolean; registration_open?: boolean; invites_enabled?: boolean;
    }>('/health')
      .then((h) => {
        registration = { open: h.registration_open ?? true, invites: h.invites_enabled ?? false };
        return (mode = h.db && h.auth ? 'live' : 'demo');
      })
      .catch(() => (mode = 'demo'));
  }
  return probe;
}

/** Resolves the mode first so the answer reflects the real deployment. */
export async function checkRegistration(): Promise<{ open: boolean; invites: boolean }> {
  const m = await resolveMode();
  if (m === 'demo') return { open: true, invites: false };
  return registration;
}

const DEMO_TOKEN = 'demo-session';

/* ── Auth ──────────────────────────────────────────────────────────── */
export const authApi = {
  async login(email: string, password: string, remember = false) {
    if ((await resolveMode()) === 'demo') {
      tokenStore.set(DEMO_TOKEN);
      return { token: DEMO_TOKEN, user: { ...DEMO_USER, email: email || DEMO_USER.email } };
    }
    const res = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember }),
    });
    tokenStore.set(res.token);
    return res;
  },

  async register(input: {
    full_name: string; email: string; password: string; institution?: string; invite_code?: string;
  }) {
    if ((await resolveMode()) === 'demo') {
      tokenStore.set(DEMO_TOKEN);
      return { token: DEMO_TOKEN, user: { ...DEMO_USER, full_name: input.full_name, email: input.email } };
    }
    const res = await request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    tokenStore.set(res.token);
    return res;
  },

  async me(): Promise<User> {
    if ((await resolveMode()) === 'demo') return demoStore.me();
    const res = await request<{ user: User }>('/auth/me');
    return res.user;
  },

  async logout() {
    tokenStore.clear();
    if (mode === 'live') await request('/auth/me', { method: 'DELETE' }).catch(() => undefined);
  },
};

/* ── Tasks ─────────────────────────────────────────────────────────── */
export const tasksApi = {
  async list(query: TaskQuery = {}) {
    if ((await resolveMode()) === 'demo') return demoStore.listTasks(query);
    return request<{ tasks: Task[]; total: number; page: number; limit: number }>(
      `/tasks${qs(query as Record<string, unknown>)}`,
    );
  },

  async create(input: TaskInput): Promise<Task> {
    if ((await resolveMode()) === 'demo') return demoStore.createTask(input);
    const res = await request<{ task: Task }>('/tasks', { method: 'POST', body: JSON.stringify(input) });
    return res.task;
  },

  async update(id: string, patch: Partial<Task> & { expected_updated_at?: string }): Promise<Task> {
    if ((await resolveMode()) === 'demo') return demoStore.updateTask(id, patch);
    const res = await request<{ task: Task }>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    return res.task;
  },

  async action(id: string, action: string): Promise<Task> {
    if ((await resolveMode()) === 'demo') return demoStore.action(id, action);
    const res = await request<{ task: Task }>(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    });
    return res.task;
  },

  async remove(id: string, hard = false) {
    if ((await resolveMode()) === 'demo') return demoStore.deleteTask(id, hard);
    return request(`/tasks/${id}${hard ? '?hard=true' : ''}`, { method: 'DELETE' });
  },

  async bulkRemove(ids: string[], mode: 'soft' | 'hard' | 'completed' = 'soft') {
    if ((await resolveMode()) === 'demo') return demoStore.bulkDelete(ids, mode);
    return request<{ deleted: number }>('/tasks', { method: 'DELETE', body: JSON.stringify({ ids, mode }) });
  },
};

/* ── Workspace administration (owner only) ─────────────────────────── */
export const adminApi = {
  async users(): Promise<ManagedUser[]> {
    const res = await request<{ users: ManagedUser[] }>('/admin?resource=users');
    return res.users;
  },
  async setSuspended(userId: string, suspended: boolean) {
    return request<{ user: ManagedUser }>(`/admin?resource=users&id=${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: suspended ? 'suspend' : 'restore' }),
    });
  },
  async removeUser(userId: string) {
    return request<{ deleted: boolean; full_name: string }>(`/admin?resource=users&id=${userId}`, {
      method: 'DELETE',
    });
  },

  async invites(): Promise<Invite[]> {
    const res = await request<{ invites: Invite[] }>('/admin?resource=invites');
    return res.invites;
  },
  async createInvite(input: InviteInput): Promise<Invite> {
    const res = await request<{ invite: Invite }>('/admin?resource=invites', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.invite;
  },
  async revokeInvite(inviteId: string) {
    return request<{ revoked: boolean }>(`/admin?resource=invites&id=${inviteId}`, { method: 'DELETE' });
  },
};

/* ── Sync ──────────────────────────────────────────────────────────── */
export const syncApi = {
  /** Version stamp for this account, or null when running on local demo data. */
  async stamp(): Promise<{ stamp: string; count: number; server_time: string } | null> {
    if ((await resolveMode()) === 'demo') return null;
    return request<{ stamp: string; count: number; server_time: string }>('/sync');
  },
};

/* ── Insights ──────────────────────────────────────────────────────── */
export const insightsApi = {
  async dashboard(): Promise<DashboardData> {
    if ((await resolveMode()) === 'demo') return demoStore.dashboard();
    return request<DashboardData>('/dashboard');
  },
  async analytics(range = 30): Promise<AnalyticsData> {
    if ((await resolveMode()) === 'demo') return demoStore.analytics(range);
    return request<AnalyticsData>(`/analytics?range=${range}`);
  },
  async history(tab = 'completed'): Promise<HistoryData> {
    if ((await resolveMode()) === 'demo') return demoStore.history(tab);
    return request<HistoryData>(`/history?tab=${tab}`);
  },
};

export { ApiError, tokenStore, demoStore };
