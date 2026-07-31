import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ApiError, insightsApi, tasksApi } from '@/services/api';
import type { Task, TaskInput, TaskQuery } from '@/types';

/** A task patch plus the version the editor was opened with. */
export type TaskPatch = Partial<Task> & { expected_updated_at?: string };
import { celebrate } from '@/utils/confetti';

export const keys = {
  tasks: (q: TaskQuery = {}) => ['tasks', q] as const,
  dashboard: ['dashboard'] as const,
  analytics: (r: number) => ['analytics', r] as const,
  history: (t: string) => ['history', t] as const,
};

export function useTasks(query: TaskQuery = {}) {
  return useQuery({
    queryKey: keys.tasks(query),
    queryFn: () => tasksApi.list(query),
    staleTime: 20_000,
  });
}

export function useDashboard() {
  return useQuery({ queryKey: keys.dashboard, queryFn: insightsApi.dashboard, staleTime: 20_000 });
}

export function useAnalytics(range = 30) {
  return useQuery({ queryKey: keys.analytics(range), queryFn: () => insightsApi.analytics(range), staleTime: 30_000 });
}

export function useHistory(tab: string) {
  return useQuery({ queryKey: keys.history(tab), queryFn: () => insightsApi.history(tab), staleTime: 20_000 });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['tasks'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['analytics'] });
    qc.invalidateQueries({ queryKey: ['history'] });
  };
}

export function useTaskMutations({ confetti = true }: { confetti?: boolean } = {}) {
  const qc = useQueryClient();
  const invalidate = useInvalidate();

  const create = useMutation({
    mutationFn: (input: TaskInput) => tasksApi.create(input),
    onSuccess: (task) => {
      invalidate();
      toast.success(`"${task.title}" scheduled`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TaskPatch }) => tasksApi.update(id, patch),
    onSuccess: () => {
      invalidate();
      toast.success('Task updated');
    },
    onError: (e: Error) => {
      // A stale write is not a failure to hide — the user needs to know their
      // edit was refused precisely so nothing was overwritten.
      if (e instanceof ApiError && e.code === 'stale_write') {
        invalidate();
        toast.error('That task changed on another device. Reloaded the latest version — please redo your edit.', {
          duration: 7000,
        });
        return;
      }
      toast.error(e.message);
    },
  });

  /**
   * Optimistic status/flag changes.
   *
   * Ticking a task used to mean: fire the request, wait for a serverless
   * round-trip, then invalidate four query keys and wait again. On a cold
   * lambda that is a second or two of a dead-looking checkbox. Now the cache
   * is patched immediately and rolled back only if the request fails.
   */
  const action = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string; silent?: boolean }) => tasksApi.action(id, action),
    onMutate: async ({ id, action: verb }) => {
      await qc.cancelQueries({ queryKey: ['tasks'] });
      const snapshot = qc.getQueriesData<{ tasks: Task[] }>({ queryKey: ['tasks'] });

      const patch = (t: Task): Task => {
        switch (verb) {
          case 'complete':   return { ...t, status: 'completed', progress: 100 };
          case 'reopen':     return { ...t, status: 'pending', progress: 0 };
          case 'start':      return { ...t, status: 'in_progress' };
          case 'pin':        return { ...t, is_pinned: !t.is_pinned };
          case 'favorite':   return { ...t, is_favorite: !t.is_favorite };
          case 'archive':    return { ...t, is_archived: true, status: 'archived' };
          case 'unarchive':  return { ...t, is_archived: false, status: 'pending' };
          default:           return t;
        }
      };

      for (const [key, value] of snapshot) {
        if (!value?.tasks) continue;
        qc.setQueryData(key, {
          ...value,
          tasks: value.tasks.map((t) => (t.task_id === id ? patch(t) : t)),
        });
      }
      return { snapshot };
    },
    onError: (e: Error, _vars, ctx) => {
      ctx?.snapshot.forEach(([key, value]) => qc.setQueryData(key, value));
      toast.error(e.message);
    },
    onSuccess: (task, vars) => {
      invalidate();
      if (vars.action === 'complete') {
        if (confetti) celebrate();
        toast.success(`Completed — "${task.title}"`, { icon: '🎉' });
      } else if (!vars.silent) {
        const labels: Record<string, string> = {
          archive: 'Archived', unarchive: 'Restored from archive', restore: 'Restored',
          reopen: 'Reopened', start: 'Marked in progress',
          pin: task.is_pinned ? 'Pinned' : 'Unpinned',
          favorite: task.is_favorite ? 'Added to favourites' : 'Removed from favourites',
        };
        if (labels[vars.action]) toast.success(labels[vars.action]);
      }
    },
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: string; hard?: boolean; task?: Task }) => tasksApi.remove(id, hard),
    onSuccess: (_res, vars) => {
      invalidate();
      if (vars.hard) return void toast.success('Permanently deleted');
      toast.success(
        (t) => (
          <span className="flex items-center gap-3">
            Task moved to trash
            <button
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20"
              onClick={() => {
                tasksApi.action(vars.id, 'restore').then(() => {
                  invalidate();
                  toast.dismiss(t.id);
                  toast.success('Task restored');
                });
              }}
            >
              Undo
            </button>
          </span>
        ),
        { duration: 6000 },
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const bulkRemove = useMutation({
    mutationFn: ({ ids, mode }: { ids: string[]; mode?: 'soft' | 'hard' | 'completed' }) =>
      tasksApi.bulkRemove(ids, mode),
    onSuccess: (res) => {
      invalidate();
      const n = (res as { deleted?: number })?.deleted ?? 0;
      toast.success(`${n} task${n === 1 ? '' : 's'} removed`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { create, update, action, remove, bulkRemove, invalidate };
}
