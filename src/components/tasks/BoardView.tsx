import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Loader2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import TaskCard, { type TaskCardActions } from '@/components/tasks/TaskCard';
import { GlassButton } from '@/components/ui';
import type { Task, TaskStatus } from '@/types';
import { cn } from '@/utils/cn';

const COLUMNS: { status: TaskStatus; label: string; color: string; icon: typeof CircleDashed; action: string }[] = [
  { status: 'pending', label: 'To do', color: '#94A3B8', icon: CircleDashed, action: 'reopen' },
  { status: 'in_progress', label: 'In progress', color: '#60A5FA', icon: Loader2, action: 'start' },
  { status: 'completed', label: 'Done', color: '#22C55E', icon: CheckCircle2, action: 'complete' },
];

/**
 * Kanban board. Cards are dragged between columns with the native HTML5 drag
 * API rather than a JS animation library — dropping a card fires exactly one
 * status mutation and nothing re-renders until the query settles.
 */
export default function BoardView({
  tasks, actions, onMove, onCreate,
}: {
  tasks: Task[];
  actions: TaskCardActions;
  onMove: (task: Task, action: string) => void;
  onCreate: () => void;
}) {
  const [dragging, setDragging] = useState<Task | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);

  const columns = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { pending: [], in_progress: [], completed: [], archived: [] };
    for (const t of tasks) map[t.status]?.push(t);
    return map;
  }, [tasks]);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {COLUMNS.map((col) => {
        const items = columns[col.status] ?? [];
        const isOver = over === col.status;
        const Icon = col.icon;

        return (
          <section
            key={col.status}
            onDragOver={(e) => {
              e.preventDefault();
              if (over !== col.status) setOver(col.status);
            }}
            onDragLeave={() => setOver((s) => (s === col.status ? null : s))}
            onDrop={() => {
              if (dragging && dragging.status !== col.status) onMove(dragging, col.action);
              setDragging(null);
              setOver(null);
            }}
            className={cn(
              'glass flex min-h-[220px] flex-col gap-3 p-3 transition-colors duration-150',
              isOver && 'border-primary/60 bg-primary/[0.07]',
            )}
          >
            <header className="flex items-center gap-2 px-1">
              <Icon size={15} style={{ color: col.color }} />
              <h2 className="font-display text-[13.5px] font-semibold">{col.label}</h2>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] tabular-nums text-[rgb(var(--text-muted))]">
                {items.length}
              </span>
              {col.status === 'pending' && (
                <GlassButton size="icon" variant="ghost" className="ml-auto" onClick={onCreate} aria-label="New task">
                  <Plus size={15} />
                </GlassButton>
              )}
            </header>

            <div className="flex flex-col gap-2.5">
              <AnimatePresence initial={false}>
                {items.map((t) => (
                  <motion.div
                    key={t.task_id}
                    draggable
                    onDragStart={() => setDragging(t)}
                    onDragEnd={() => { setDragging(null); setOver(null); }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: dragging?.task_id === t.task_id ? 0.4 : 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.16 }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <TaskCard task={t} actions={actions} compact />
                  </motion.div>
                ))}
              </AnimatePresence>

              {items.length === 0 && (
                <p className="rounded-[14px] border border-dashed border-white/12 px-3 py-6 text-center text-[12px] text-[rgb(var(--text-muted))]">
                  {isOver ? 'Drop here' : 'Nothing here yet'}
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
