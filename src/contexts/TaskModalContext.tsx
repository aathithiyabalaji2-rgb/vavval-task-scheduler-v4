import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import TaskModal from '@/components/tasks/TaskModal';
import { useTaskMutations } from '@/hooks/useTasks';
import type { Task, TaskInput } from '@/types';

interface Value {
  openCreate: (defaultDate?: string) => void;
  openEdit: (task: Task) => void;
  close: () => void;
  /** True while the editor is open — live sync uses this to hold off refetches. */
  isEditing: boolean;
}

const Ctx = createContext<Value | null>(null);

export function TaskModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();
  const { create, update } = useTaskMutations();

  const openCreate = useCallback((date?: string) => {
    setTask(null);
    setDefaultDate(date);
    setOpen(true);
  }, []);

  const openEdit = useCallback((t: Task) => {
    setTask(t);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const submit = async (values: TaskInput) => {
    if (task) {
      // `expected_updated_at` is the version this form was opened with — the
      // API rejects the write if another device has touched the task since.
      await update.mutateAsync({
        id: task.task_id,
        patch: { ...values, expected_updated_at: task.updated_at },
      });
    } else {
      await create.mutateAsync(values);
    }
    setOpen(false);
  };

  const value = useMemo(
    () => ({ openCreate, openEdit, close, isEditing: open }),
    [openCreate, openEdit, close, open],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <TaskModal
        open={open}
        onClose={close}
        onSubmit={submit}
        task={task}
        defaultDate={defaultDate}
        saving={create.isPending || update.isPending}
      />
    </Ctx.Provider>
  );
}

export function useTaskModal() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTaskModal must be used inside <TaskModalProvider>');
  return ctx;
}
