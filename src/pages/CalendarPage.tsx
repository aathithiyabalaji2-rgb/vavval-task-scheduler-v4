import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import TaskCard from '@/components/tasks/TaskCard';
import { CardSkeleton, EmptyState, GlassButton, GlassCard, Segmented } from '@/components/ui';
import { categoryMeta } from '@/constants';
import { useTaskModal } from '@/contexts/TaskModalContext';
import { useTaskMutations, useTasks } from '@/hooks/useTasks';
import type { Task } from '@/types';
import { addDays, fmtTime, format, isSameDay, monthMatrix, toDate, weekDays } from '@/utils/date';
import { cn } from '@/utils/cn';
import { duplicateOf } from '@/utils/task';

type View = 'month' | 'week' | 'day' | 'agenda';
const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 → 22:00

export default function CalendarPage() {
  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(new Date());
  const [dragId, setDragId] = useState<string | null>(null);

  const { data, isLoading } = useTasks({ scope: 'active', limit: 500 });
  const { action, remove, update, create } = useTaskMutations();
  const { openCreate, openEdit } = useTaskModal();

  const tasks = useMemo(() => data?.tasks ?? [], [data]);
  const byDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.due_date) continue;
      const list = map.get(t.due_date) ?? [];
      list.push(t);
      map.set(t.due_date, list);
    }
    map.forEach((list) => list.sort((a, b) => (a.start_time ?? '99').localeCompare(b.start_time ?? '99')));
    return map;
  }, [tasks]);

  const cardActions = {
    onToggleComplete: (t: Task) =>
      action.mutate({ id: t.task_id, action: t.status === 'completed' ? 'reopen' : 'complete' }),
    onEdit: openEdit,
    onDelete: (t: Task) => remove.mutate({ id: t.task_id }),
    onAction: (t: Task, a: string) => action.mutate({ id: t.task_id, action: a }),
    onDuplicate: (t: Task) => create.mutate(duplicateOf(t)),
  };

  const step = (dir: number) => {
    const d = new Date(cursor);
    if (view === 'month') d.setMonth(d.getMonth() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursor(d);
  };

  const dropOn = (iso: string) => {
    if (!dragId) return;
    const task = tasks.find((t) => t.task_id === dragId);
    setDragId(null);
    if (!task || task.due_date === iso) return;
    update.mutate({ id: task.task_id, patch: { due_date: iso } });
  };

  const heading =
    view === 'month' ? format(cursor, 'MMMM yyyy')
      : view === 'week' ? `${format(weekDays(cursor)[0], 'dd MMM')} – ${format(weekDays(cursor)[6], 'dd MMM yyyy')}`
        : view === 'day' ? format(cursor, 'EEEE, dd MMMM yyyy')
          : 'Upcoming agenda';

  return (
    <div className="space-y-4 pb-6">
      <GlassCard hover={false} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <GlassButton size="icon" variant="outline" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft size={17} />
          </GlassButton>
          <GlassButton size="icon" variant="outline" onClick={() => step(1)} aria-label="Next">
            <ChevronRight size={17} />
          </GlassButton>
          <GlassButton size="sm" variant="ghost" onClick={() => setCursor(new Date())}>Today</GlassButton>
          <h2 className="ml-2 font-display text-[16px] font-semibold sm:text-lg">{heading}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            value={view}
            onChange={setView}
            size="sm"
            options={[
              { value: 'month', label: 'Month' },
              { value: 'week', label: 'Week' },
              { value: 'day', label: 'Day' },
              { value: 'agenda', label: 'Agenda' },
            ]}
          />
          <GlassButton size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => openCreate(format(cursor, 'yyyy-MM-dd'))}>
            New
          </GlassButton>
        </div>
      </GlassCard>

      {isLoading ? (
        <CardSkeleton rows={10} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
          >
            {view === 'month' && (
              <GlassCard hover={false} padded={false} className="overflow-hidden p-3 sm:p-4">
                <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-[rgb(var(--text-muted))]">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthMatrix(cursor).map((day) => {
                    const iso = format(day, 'yyyy-MM-dd');
                    const items = byDate.get(iso) ?? [];
                    const outside = day.getMonth() !== cursor.getMonth();
                    const today = isSameDay(day, new Date());
                    return (
                      <div
                        key={iso}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => dropOn(iso)}
                        onDoubleClick={() => openCreate(iso)}
                        className={cn(
                          'group/day relative min-h-[92px] cursor-pointer rounded-[16px] border p-1.5 transition-all duration-300 sm:min-h-[112px]',
                          outside ? 'border-white/[0.05] bg-white/[0.015] opacity-45' : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]',
                          today && 'border-primary/60 bg-primary-500/10',
                        )}
                        style={today ? { boxShadow: '0 0 30px -12px rgb(var(--primary) / 1)' } : undefined}
                      >
                        <div className="flex items-center justify-between px-1">
                          <span className={cn('text-[12px] font-semibold tabular-nums', today && 'text-primary-400')}>
                            {format(day, 'd')}
                          </span>
                          <button
                            onClick={(e) => { e.stopPropagation(); openCreate(iso); }}
                            className="opacity-0 transition group-hover/day:opacity-100"
                            aria-label={`Add task on ${iso}`}
                          >
                            <Plus size={12} className="text-[rgb(var(--text-muted))] hover:text-primary-400" />
                          </button>
                        </div>
                        <div className="mt-1 space-y-1">
                          {items.slice(0, 3).map((t) => (
                            <button
                              key={t.task_id}
                              draggable
                              onDragStart={() => setDragId(t.task_id)}
                              onDragEnd={() => setDragId(null)}
                              onClick={(e) => { e.stopPropagation(); openEdit(t); }}
                              className={cn(
                                'block w-full truncate rounded-lg px-1.5 py-1 text-left text-[10.5px] font-medium transition hover:brightness-125',
                                t.status === 'completed' && 'line-through opacity-55',
                              )}
                              style={{ background: `${t.color}26`, color: t.color, border: `1px solid ${t.color}3d` }}
                              title={t.title}
                            >
                              {t.start_time ? `${t.start_time} ` : ''}{t.title}
                            </button>
                          ))}
                          {items.length > 3 && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setCursor(day); setView('day'); }}
                              className="w-full rounded-lg px-1.5 text-left text-[10px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text))]"
                            >
                              +{items.length - 3} more
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {view === 'week' && (
              <GlassCard hover={false} className="overflow-x-auto">
                <div className="grid min-w-[860px] grid-cols-7 gap-2">
                  {weekDays(cursor).map((day) => {
                    const iso = format(day, 'yyyy-MM-dd');
                    const items = byDate.get(iso) ?? [];
                    const today = isSameDay(day, new Date());
                    return (
                      <div
                        key={iso}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => dropOn(iso)}
                        className={cn(
                          'min-h-[380px] rounded-[18px] border border-white/10 bg-white/[0.035] p-2 transition hover:border-white/20',
                          today && 'border-primary/50 bg-primary-500/10',
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between px-1">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[rgb(var(--text-muted))]">{format(day, 'EEE')}</p>
                            <p className={cn('font-display text-[15px] font-bold', today && 'text-primary-400')}>{format(day, 'd')}</p>
                          </div>
                          <button onClick={() => openCreate(iso)} aria-label="Add task">
                            <Plus size={13} className="text-[rgb(var(--text-muted))] hover:text-primary-400" />
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {items.map((t) => {
                            const Icon = categoryMeta(t.category).icon;
                            return (
                              <button
                                key={t.task_id}
                                draggable
                                onDragStart={() => setDragId(t.task_id)}
                                onClick={() => openEdit(t)}
                                className={cn(
                                  'flex w-full items-start gap-1.5 rounded-[12px] px-2 py-1.5 text-left transition hover:brightness-125',
                                  t.status === 'completed' && 'opacity-55',
                                )}
                                style={{ background: `${t.color}1f`, border: `1px solid ${t.color}3d` }}
                              >
                                <Icon size={12} style={{ color: t.color }} className="mt-0.5 shrink-0" />
                                <span className="min-w-0">
                                  <span className={cn('block truncate text-[11.5px] font-medium', t.status === 'completed' && 'line-through')}>
                                    {t.title}
                                  </span>
                                  {t.start_time && (
                                    <span className="block text-[10px] text-[rgb(var(--text-muted))]">{fmtTime(t.start_time)}</span>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                          {items.length === 0 && (
                            <p className="px-1 py-6 text-center text-[11px] text-[rgb(var(--text-muted))]/70">Free</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {view === 'day' && (
              <GlassCard hover={false}>
                <div className="space-y-1">
                  {HOURS.map((h) => {
                    const iso = format(cursor, 'yyyy-MM-dd');
                    const slot = (byDate.get(iso) ?? []).filter((t) => {
                      if (!t.start_time) return h === 9;
                      return Number(t.start_time.split(':')[0]) === h;
                    });
                    return (
                      <div key={h} className="flex gap-3 border-b border-white/[0.06] py-2 last:border-0">
                        <span className="w-16 shrink-0 pt-1 text-[11.5px] tabular-nums text-[rgb(var(--text-muted))]">
                          {String(h).padStart(2, '0')}:00
                        </span>
                        <div className="flex-1 space-y-1.5">
                          {slot.length === 0 ? (
                            <button
                              onClick={() => openCreate(iso)}
                              className="h-8 w-full rounded-[12px] border border-dashed border-white/[0.08] text-left text-[11px] text-transparent transition hover:border-primary/40 hover:text-[rgb(var(--text-muted))]"
                            >
                              <span className="pl-3">+ Add task at {String(h).padStart(2, '0')}:00</span>
                            </button>
                          ) : (
                            slot.map((t) => {
                              const Icon = categoryMeta(t.category).icon;
                              return (
                                <button
                                  key={t.task_id}
                                  onClick={() => openEdit(t)}
                                  className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition hover:brightness-125"
                                  style={{ background: `${t.color}1f`, border: `1px solid ${t.color}3d` }}
                                >
                                  <Icon size={15} style={{ color: t.color }} />
                                  <span className="min-w-0 flex-1">
                                    <span className={cn('block truncate text-[13px] font-medium', t.status === 'completed' && 'line-through opacity-60')}>
                                      {t.title}
                                    </span>
                                    <span className="block text-[11px] text-[rgb(var(--text-muted))]">
                                      {t.start_time ? `${fmtTime(t.start_time)}${t.end_time ? ` – ${fmtTime(t.end_time)}` : ''}` : 'Anytime'}
                                    </span>
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {view === 'agenda' && (
              <div className="space-y-5">
                {Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)).map((day) => {
                  const iso = format(day, 'yyyy-MM-dd');
                  const items = byDate.get(iso) ?? [];
                  if (items.length === 0) return null;
                  return (
                    <section key={iso} className="space-y-2.5">
                      <h3 className="flex items-center gap-2 px-1 font-display text-[14px] font-semibold">
                        {isSameDay(day, new Date()) ? 'Today' : format(day, 'EEEE, dd MMM')}
                        <span className="text-[12px] font-normal text-[rgb(var(--text-muted))]">{items.length}</span>
                      </h3>
                      <div className="grid gap-3 lg:grid-cols-2">
                        {items.map((t) => <TaskCard key={t.task_id} task={t} actions={cardActions} compact />)}
                      </div>
                    </section>
                  );
                })}
                {tasks.length === 0 && (
                  <GlassCard hover={false}>
                    <EmptyState
                      icon={<CalendarDays size={26} />}
                      title="Your agenda is clear"
                      message="Schedule a task and it will appear here for the next two weeks."
                      action={<GlassButton variant="primary" icon={<Plus size={15} />} onClick={() => openCreate()}>New task</GlassButton>}
                    />
                  </GlassCard>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <p className="px-1 text-center text-[11.5px] text-[rgb(var(--text-muted))]">
        Tip · drag a task onto another day to reschedule it, or double-click any empty day to create one.
      </p>
    </div>
  );
}
