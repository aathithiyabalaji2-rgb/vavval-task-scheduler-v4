import { AnimatePresence, Reorder } from 'framer-motion';
import {
  ArrowUpDown, CheckCircle2, Filter, Kanban, ListChecks, Plus, Rows3, Search, Trash2, X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import BoardView from '@/components/tasks/BoardView';
import QuickAdd from '@/components/tasks/QuickAdd';
import TaskCard from '@/components/tasks/TaskCard';
import {
  CardSkeleton, Chip, ConfirmDialog, EmptyState, ErrorState, GlassButton, GlassCard,
  GlassInput, GlassSelect, Segmented,
} from '@/components/ui';
import { CATEGORIES, PRIORITIES, SORT_OPTIONS, STATUSES } from '@/constants';
import { useTaskModal } from '@/contexts/TaskModalContext';
import { useUI } from '@/contexts/UIContext';
import { useDebounced } from '@/hooks/useShortcuts';
import { useTaskMutations, useTasks } from '@/hooks/useTasks';
import type { Task, TaskCategory, TaskPriority, TaskQuery, TaskStatus } from '@/types';
import { duplicateOf } from '@/utils/task';

type Scope = 'active' | 'archived' | 'trash';

export default function Tasks() {
  const [scope, setScope] = useState<Scope>('active');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<TaskCategory | 'all'>('all');
  const [priority, setPriority] = useState<TaskPriority | 'all'>('all');
  const [status, setStatus] = useState<TaskStatus | 'all'>('all');
  const [sort, setSort] = useState<TaskQuery['sort']>('due_date');
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ kind: 'one' | 'bulk' | 'completed'; task?: Task } | null>(null);
  const [order, setOrder] = useState<Task[]>([]);
  const { taskView, set: setPref } = useUI();

  const debouncedSearch = useDebounced(search, 300);
  const query: TaskQuery = { scope, search: debouncedSearch, category, priority, status, sort, limit: 300 };
  const { data, isLoading, isError, refetch } = useTasks(query);
  const { action, remove, bulkRemove, create } = useTaskMutations();
  const { openCreate, openEdit } = useTaskModal();

  const tasks = useMemo(() => data?.tasks ?? [], [data]);
  useEffect(() => setOrder(tasks), [tasks]);
  useEffect(() => setSelected([]), [scope]);

  const activeFilters = [category, priority, status].filter((f) => f !== 'all').length;

  const cardActions = {
    onToggleComplete: (t: Task) =>
      action.mutate({ id: t.task_id, action: t.status === 'completed' ? 'reopen' : 'complete' }),
    onEdit: openEdit,
    onDelete: (t: Task) => (scope === 'trash' ? setConfirm({ kind: 'one', task: t }) : remove.mutate({ id: t.task_id })),
    onAction: (t: Task, a: string) => action.mutate({ id: t.task_id, action: a }),
    onDuplicate: (t: Task) => create.mutate(duplicateOf(t)),
  };

  const clearFilters = () => {
    setCategory('all');
    setPriority('all');
    setStatus('all');
    setSearch('');
  };

  const grouped = useMemo(() => {
    const map = { overdue: [] as Task[], today: [] as Task[], upcoming: [] as Task[], later: [] as Task[] };
    const today = new Date().toISOString().slice(0, 10);
    for (const t of order) {
      if (t.status === 'completed') map.later.push(t);
      else if (t.due_date && t.due_date < today) map.overdue.push(t);
      else if (t.due_date === today) map.today.push(t);
      else if (t.due_date) map.upcoming.push(t);
      else map.later.push(t);
    }
    return map;
  }, [order]);

  const board = taskView === 'board' && scope === 'active';

  return (
    <div className="space-y-4 pb-6">
      {/* Quick capture */}
      <GlassCard hover={false} padded={false} className="p-4">
        <QuickAdd onExpand={() => openCreate()} />
      </GlassCard>

      {/* Toolbar */}
      <GlassCard hover={false} className="space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <GlassInput
              placeholder="Search by title, description or notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search size={15} />}
              wrapClass="w-full"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-[13px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text))]"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              value={scope}
              onChange={setScope}
              size="sm"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'archived', label: 'Archived' },
                { value: 'trash', label: 'Trash' },
              ]}
            />
            <GlassButton
              size="sm"
              variant={showFilters || activeFilters ? 'primary' : 'outline'}
              icon={<Filter size={14} />}
              onClick={() => setShowFilters((v) => !v)}
            >
              Filters{activeFilters ? ` (${activeFilters})` : ''}
            </GlassButton>
            <GlassSelect
              className="h-9 w-[150px] text-[12.5px]"
              value={sort}
              onChange={(e) => setSort(e.target.value as TaskQuery['sort'])}
              options={SORT_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
            />
            <Segmented
              value={taskView}
              onChange={(v) => setPref('taskView', v)}
              size="sm"
              options={[
                { value: 'list', label: 'List', icon: <Rows3 size={13} /> },
                { value: 'board', label: 'Board', icon: <Kanban size={13} /> },
              ]}
            />
            <GlassButton size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openCreate()}>
              New
            </GlassButton>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showFilters && (
            <div className="space-y-3 border-t border-white/10 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11.5px] uppercase tracking-wider text-[rgb(var(--text-muted))]">Category</span>
                <Chip active={category === 'all'} onClick={() => setCategory('all')}>All</Chip>
                {CATEGORIES.map((c) => (
                  <Chip key={c.value} active={category === c.value} color={c.color} onClick={() => setCategory(c.value)}>
                    <c.icon size={12} /> {c.label}
                  </Chip>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11.5px] uppercase tracking-wider text-[rgb(var(--text-muted))]">Priority</span>
                <Chip active={priority === 'all'} onClick={() => setPriority('all')}>All</Chip>
                {PRIORITIES.map((p) => (
                  <Chip key={p.value} active={priority === p.value} color={p.color} onClick={() => setPriority(p.value)}>
                    {p.label}
                  </Chip>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11.5px] uppercase tracking-wider text-[rgb(var(--text-muted))]">Status</span>
                <Chip active={status === 'all'} onClick={() => setStatus('all')}>All</Chip>
                {STATUSES.map((s) => (
                  <Chip key={s.value} active={status === s.value} color={s.color} onClick={() => setStatus(s.value)}>
                    {s.label}
                  </Chip>
                ))}
                {activeFilters > 0 && (
                  <button onClick={clearFilters} className="ml-auto text-[12px] text-primary-400 hover:text-primary-300">
                    Clear all
                  </button>
                )}
              </div>
            </div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[12px] text-[rgb(var(--text-muted))]">
          <span>
            {order.length} task{order.length === 1 ? '' : 's'}
            {selected.length > 0 && ` · ${selected.length} selected`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {selected.length > 0 && (
              <>
                <GlassButton size="sm" variant="ghost" onClick={() => setSelected([])}>Clear selection</GlassButton>
                <GlassButton size="sm" variant="danger" icon={<Trash2 size={13} />} onClick={() => setConfirm({ kind: 'bulk' })}>
                  Delete {selected.length}
                </GlassButton>
              </>
            )}
            {scope === 'active' && (
              <GlassButton size="sm" variant="outline" icon={<CheckCircle2 size={13} />} onClick={() => setConfirm({ kind: 'completed' })}>
                Clear completed
              </GlassButton>
            )}
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <ArrowUpDown size={12} /> {board ? 'Drag cards between columns' : 'Drag to reorder'}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* List */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} rows={2} />)}
        </div>
      ) : order.length === 0 ? (
        <GlassCard hover={false}>
          <EmptyState
            icon={<ListChecks size={26} />}
            title={search || activeFilters ? 'No tasks match those filters' : scope === 'trash' ? 'Trash is empty' : 'No tasks yet'}
            message={
              search || activeFilters
                ? 'Try widening your search or clearing a filter.'
                : scope === 'trash'
                  ? 'Deleted tasks land here first so you can restore them.'
                  : 'Create your first task and it will show up right here.'
            }
            action={
              search || activeFilters ? (
                <GlassButton variant="outline" onClick={clearFilters}>Clear filters</GlassButton>
              ) : scope === 'active' ? (
                <GlassButton variant="primary" icon={<Plus size={15} />} onClick={() => openCreate()}>Create a task</GlassButton>
              ) : undefined
            }
          />
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {board ? (
            <BoardView
              tasks={order}
              actions={cardActions}
              onMove={(t, a) => action.mutate({ id: t.task_id, action: a })}
              onCreate={() => openCreate()}
            />
          ) : scope === 'active' ? (
            (['overdue', 'today', 'upcoming', 'later'] as const).map((group) => {
              const items = grouped[group];
              if (items.length === 0) return null;
              const labels = { overdue: 'Overdue', today: 'Today', upcoming: 'Upcoming', later: 'Later & completed' };
              const colors = { overdue: '#EF4444', today: '#F59E0B', upcoming: '#60A5FA', later: '#94A3B8' };
              return (
                <section key={group} className="space-y-3">
                  <h2 className="flex items-center gap-2 px-1 font-display text-[14px] font-semibold">
                    <span className="h-2 w-2 rounded-full" style={{ background: colors[group], boxShadow: `0 0 10px ${colors[group]}` }} />
                    {labels[group]}
                    <span className="text-[12px] font-normal text-[rgb(var(--text-muted))]">{items.length}</span>
                  </h2>
                  <div className="grid gap-3 lg:grid-cols-2">
                    <AnimatePresence initial={false}>
                      {items.map((t) => (
                        <TaskCard
                          key={t.task_id}
                          task={t}
                          actions={cardActions}
                          selectable
                          selected={selected.includes(t.task_id)}
                          onSelect={(id, checked) =>
                            setSelected((s) => (checked ? [...s, id] : s.filter((x) => x !== id)))
                          }
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              );
            })
          ) : (
            <Reorder.Group axis="y" values={order} onReorder={setOrder} className="grid gap-3 lg:grid-cols-2">
              <AnimatePresence initial={false}>
                {order.map((t) => (
                  <Reorder.Item key={t.task_id} value={t} className="list-none">
                    <TaskCard
                      task={t}
                      actions={cardActions}
                      dragHandle
                      selectable
                      selected={selected.includes(t.task_id)}
                      onSelect={(id, checked) => setSelected((s) => (checked ? [...s, id] : s.filter((x) => x !== id)))}
                    />
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === 'completed' ? 'Clear completed tasks?'
            : confirm?.kind === 'bulk' ? `Delete ${selected.length} tasks?`
              : 'Delete permanently?'
        }
        message={
          confirm?.kind === 'completed'
            ? 'Every completed task moves to trash. You can restore them from the Trash tab.'
            : confirm?.kind === 'bulk'
              ? 'The selected tasks move to trash and can be restored later.'
              : 'This task will be erased for good. This cannot be undone.'
        }
        confirmLabel={confirm?.kind === 'one' ? 'Delete forever' : 'Delete'}
        loading={bulkRemove.isPending || remove.isPending}
        onConfirm={async () => {
          if (confirm?.kind === 'completed') await bulkRemove.mutateAsync({ ids: [], mode: 'completed' });
          else if (confirm?.kind === 'bulk') await bulkRemove.mutateAsync({ ids: selected, mode: 'soft' });
          else if (confirm?.task) await remove.mutateAsync({ id: confirm.task.task_id, hard: true });
          setSelected([]);
          setConfirm(null);
        }}
      />
    </div>
  );
}
