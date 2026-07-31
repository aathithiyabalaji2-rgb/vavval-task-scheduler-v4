import { AnimatePresence } from 'framer-motion';
import { Download, FileJson, History as HistoryIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import TaskCard from '@/components/tasks/TaskCard';
import {
  CardSkeleton, ConfirmDialog, EmptyState, ErrorState, GlassButton, GlassCard, Segmented,
} from '@/components/ui';
import { useTaskModal } from '@/contexts/TaskModalContext';
import { useHistory, useTaskMutations } from '@/hooks/useTasks';
import type { ActivityEntry, Task } from '@/types';
import { format } from '@/utils/date';
import { exportCSV, exportJSON } from '@/utils/export';
import { duplicateOf } from '@/utils/task';

type Tab = 'completed' | 'archived' | 'trash' | 'updated' | 'created';

const COPY: Record<Tab, { title: string; message: string }> = {
  completed: { title: 'No completed tasks yet', message: 'Finish something and it will be recorded here.' },
  archived: { title: 'Nothing archived', message: 'Archive tasks you want out of the way but not deleted.' },
  trash: { title: 'Trash is empty', message: 'Deleted tasks stay here until you purge them.' },
  updated: { title: 'No recent edits', message: 'Tasks you change will appear in this list.' },
  created: { title: 'No tasks created yet', message: 'Your newest tasks will show up here.' },
};

export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>('completed');
  const [purge, setPurge] = useState(false);
  const { data, isLoading, isError, refetch } = useHistory(tab);
  const { action, remove, bulkRemove, create } = useTaskMutations();
  const { openEdit } = useTaskModal();

  const tasks: Task[] = data?.tasks ?? [];
  const activity: ActivityEntry[] = data?.activity ?? [];

  const cardActions = {
    onToggleComplete: (t: Task) =>
      action.mutate({ id: t.task_id, action: t.status === 'completed' ? 'reopen' : 'complete' }),
    onEdit: openEdit,
    onDelete: (t: Task) => remove.mutate({ id: t.task_id, hard: tab === 'trash' }),
    onAction: (t: Task, a: string) => action.mutate({ id: t.task_id, action: a }),
    onDuplicate: (t: Task) => create.mutate(duplicateOf(t)),
  };

  return (
    <div className="space-y-4 pb-6">
      <GlassCard hover={false} className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Task history</h2>
          <p className="text-[12.5px] text-[rgb(var(--text-muted))]">
            {tasks.length} record{tasks.length === 1 ? '' : 's'} in this view
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            value={tab}
            onChange={setTab}
            size="sm"
            options={[
              { value: 'completed', label: 'Completed' },
              { value: 'archived', label: 'Archived' },
              { value: 'trash', label: 'Trash' },
              { value: 'updated', label: 'Updated' },
              { value: 'created', label: 'Created' },
            ]}
          />
          <GlassButton size="sm" variant="outline" icon={<Download size={14} />} onClick={() => exportCSV(tasks, `vavval-${tab}.csv`)}>
            CSV
          </GlassButton>
          <GlassButton size="sm" variant="ghost" icon={<FileJson size={14} />} onClick={() => exportJSON(tasks, `vavval-${tab}.json`)}>
            JSON
          </GlassButton>
          {tab === 'trash' && tasks.length > 0 && (
            <GlassButton size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={() => setPurge(true)}>
              Empty trash
            </GlassButton>
          )}
        </div>
      </GlassCard>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} rows={2} />)
          ) : tasks.length === 0 ? (
            <GlassCard hover={false}>
              <EmptyState icon={<HistoryIcon size={26} />} title={COPY[tab].title} message={COPY[tab].message} />
            </GlassCard>
          ) : (
            <AnimatePresence mode="popLayout">
              {tasks.map((t) => <TaskCard key={t.task_id} task={t} actions={cardActions} compact />)}
            </AnimatePresence>
          )}
        </div>

        <GlassCard hover={false} className="h-fit">
          <h3 className="mb-3.5 font-display text-[15px] font-semibold">Activity log</h3>
          {activity.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[rgb(var(--text-muted))]">Nothing logged yet.</p>
          ) : (
            <ol className="relative space-y-3 pl-5">
              <span className="absolute bottom-1 left-[5px] top-1 w-px bg-gradient-to-b from-primary-500/50 to-transparent" />
              {activity.slice(0, 20).map((a) => (
                <li key={a.activity_id} className="relative">
                  <span
                    className="absolute -left-5 top-1.5 h-2 w-2 rounded-full"
                    style={{
                      background: a.action === 'completed' ? '#22C55E' : a.action === 'deleted' ? '#EF4444' : '#60A5FA',
                      boxShadow: '0 0 10px currentColor',
                    }}
                  />
                  <p className="text-[12.5px]">
                    <span className="font-medium capitalize">{a.action}</span>
                    {a.title ? <span className="text-[rgb(var(--text-muted))]"> · {a.title}</span> : null}
                  </p>
                  <p className="text-[10.5px] text-[rgb(var(--text-muted))]">
                    {format(new Date(a.created_at), 'dd MMM yyyy · h:mm a')}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </GlassCard>
      </div>

      <ConfirmDialog
        open={purge}
        onClose={() => setPurge(false)}
        title="Empty the trash?"
        message={`All ${tasks.length} task(s) in the trash will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete forever"
        loading={bulkRemove.isPending}
        onConfirm={async () => {
          await bulkRemove.mutateAsync({ ids: tasks.map((t) => t.task_id), mode: 'hard' });
          setPurge(false);
        }}
      />
    </div>
  );
}
