import { motion } from 'framer-motion';
import {
  AlarmClock, ArrowRight, CalendarCheck2, CalendarDays, CheckCircle2, Clock3, FileText,
  FolderKanban, Flame, ListTodo, Plus, Sparkles, TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PomodoroCard from '@/components/dashboard/PomodoroCard';
import StatCard from '@/components/dashboard/StatCard';
import TaskCard from '@/components/tasks/TaskCard';
import {
  CardSkeleton, EmptyState, ErrorState, GlassButton, GlassCard, ProgressRing,
} from '@/components/ui';
import { categoryMeta } from '@/constants';
import { useTaskModal } from '@/contexts/TaskModalContext';
import { useDashboard, useTaskMutations } from '@/hooks/useTasks';
import type { Task } from '@/types';
import { fmtTime, format, minutesToHuman, relativeDue } from '@/utils/date';
import { cn } from '@/utils/cn';
import { duplicateOf } from '@/utils/task';

export default function Dashboard() {
  const { data, isLoading, isError, refetch } = useDashboard();
  const { openCreate, openEdit } = useTaskModal();
  const { action, remove, create } = useTaskMutations();
  const navigate = useNavigate();

  const cardActions = {
    onToggleComplete: (t: Task) =>
      action.mutate({ id: t.task_id, action: t.status === 'completed' ? 'reopen' : 'complete' }),
    onEdit: openEdit,
    onDelete: (t: Task) => remove.mutate({ id: t.task_id }),
    onAction: (t: Task, a: string) => action.mutate({ id: t.task_id, action: a }),
    onDuplicate: (t: Task) =>
      create.mutate(duplicateOf(t)),
  };

  if (isError) return <ErrorState onRetry={() => refetch()} />;

  if (isLoading || !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} rows={2} />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <CardSkeleton rows={6} />
          <CardSkeleton rows={6} />
          <CardSkeleton rows={6} />
        </div>
      </div>
    );
  }

  const { stats, progress, timeline, activeTask, upcoming, activity } = data;
  const now = new Date();

  return (
    <div className="space-y-5 pb-4">
      {/* Hero */}
      <GlassCard hover={false} className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full"
          style={{ background: 'radial-gradient(circle, rgb(var(--primary) / .45), transparent 68%)', filter: 'blur(48px)' }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-[rgb(var(--text-muted))]">
              <Sparkles size={14} className="text-primary-400" />
              {format(now, 'EEEE, dd MMMM yyyy')}
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {stats.today > 0 ? (
                <>You have <span className="text-gradient">{stats.today} task{stats.today === 1 ? '' : 's'}</span> due today</>
              ) : (
                <>Today is <span className="text-gradient">clear</span> — nice work</>
              )}
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[rgb(var(--text-muted))]">
              {stats.overdue > 0
                ? `${stats.overdue} overdue · ${stats.high_priority} high priority waiting.`
                : `${stats.upcoming} upcoming · ${minutesToHuman(stats.study_minutes_week)} studied this week.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <GlassButton variant="primary" icon={<Plus size={16} />} onClick={() => openCreate()}>
                New task
              </GlassButton>
              <GlassButton variant="outline" icon={<CalendarDays size={16} />} onClick={() => navigate('/calendar')}>
                Open calendar
              </GlassButton>
              <GlassButton variant="ghost" icon={<TrendingUp size={16} />} onClick={() => navigate('/analytics')}>
                Analytics
              </GlassButton>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-center gap-5 sm:gap-7">
            <ProgressRing value={progress.daily} size={110} stroke={9} color="#8B5CF6" sub="Today" />
            <div className="hidden sm:flex sm:flex-col sm:gap-4">
              <ProgressRing value={progress.weekly} size={74} stroke={7} color="#60A5FA" sub="Week" />
              <ProgressRing value={progress.monthly} size={74} stroke={7} color="#22C55E" sub="Month" />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Counters */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Due today" value={stats.today} icon={CalendarCheck2} color="#8B5CF6" delay={0.02}
          hint={`${stats.in_progress} in progress`} progress={progress.daily} onClick={() => navigate('/tasks')} />
        <StatCard label="Upcoming" value={stats.upcoming} icon={Clock3} color="#60A5FA" delay={0.06}
          hint="Scheduled ahead" onClick={() => navigate('/calendar')} />
        <StatCard label="Overdue" value={stats.overdue} icon={AlarmClock} color="#EF4444" delay={0.1}
          hint={stats.overdue ? 'Needs attention' : 'Nothing late'} onClick={() => navigate('/tasks')} />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} color="#22C55E" delay={0.14}
          hint={`${progress.completion}% completion rate`} progress={progress.completion} onClick={() => navigate('/history')} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending" value={stats.pending} icon={ListTodo} color="#94A3B8" delay={0.02} />
        <StatCard label="High priority" value={stats.high_priority} icon={Flame} color="#F59E0B" delay={0.06} />
        <StatCard label="Assignments" value={stats.assignments} icon={FileText} color="#60A5FA" delay={0.1} />
        <StatCard label="Projects" value={stats.projects} icon={FolderKanban} color="#F9A826" delay={0.14} />
      </div>

      {/* Main grid */}
      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        {/* Timeline */}
        <GlassCard hover={false} className="min-h-[320px]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[15px] font-semibold">Today's timeline</h3>
              <p className="text-[11.5px] text-[rgb(var(--text-muted))]">
                {timeline.length} scheduled · {format(now, 'h:mm a')}
              </p>
            </div>
            <GlassButton size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openCreate()}>
              Add
            </GlassButton>
          </div>

          {timeline.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 size={26} />}
              title="Nothing scheduled today"
              message="Add your first task for today and it will appear on this timeline."
              action={<GlassButton variant="primary" icon={<Plus size={15} />} onClick={() => openCreate()}>Schedule a task</GlassButton>}
            />
          ) : (
            <ol className="relative space-y-3.5 pl-6">
              <span className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-primary-500/60 via-secondary-500/30 to-transparent" />
              {timeline.map((t, i) => {
                const cat = categoryMeta(t.category);
                const Icon = cat.icon;
                const done = t.status === 'completed';
                return (
                  <motion.li
                    key={t.task_id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative"
                  >
                    <span
                      className="absolute -left-6 top-3 grid h-[15px] w-[15px] place-items-center rounded-full border-2"
                      style={{
                        background: done ? t.color : 'rgb(15,23,42)',
                        borderColor: t.color,
                        boxShadow: `0 0 12px ${t.color}aa`,
                      }}
                    />
                    <button
                      onClick={() => openEdit(t)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left transition-all duration-300 hover:border-white/25 hover:bg-white/[0.08]',
                        done && 'opacity-60',
                      )}
                    >
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                        style={{ background: `${t.color}22`, color: t.color }}
                      >
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-[13.5px] font-medium', done && 'line-through')}>
                          {t.title}
                        </span>
                        <span className="block text-[11.5px] text-[rgb(var(--text-muted))]">
                          {t.start_time ? `${fmtTime(t.start_time)}${t.end_time ? ` – ${fmtTime(t.end_time)}` : ''}` : 'Anytime today'}
                          {t.estimated_duration ? ` · ${minutesToHuman(t.estimated_duration)}` : ''}
                        </span>
                      </span>
                      <ArrowRight size={15} className="shrink-0 text-[rgb(var(--text-muted))]" />
                    </button>
                  </motion.li>
                );
              })}
            </ol>
          )}
        </GlassCard>

        <div className="space-y-5">
          {/* Active task */}
          {activeTask ? (
            <div>
              <h3 className="mb-2.5 px-1 font-display text-[15px] font-semibold">Current active task</h3>
              <TaskCard task={activeTask} actions={cardActions} />
            </div>
          ) : (
            <GlassCard hover={false}>
              <h3 className="font-display text-[15px] font-semibold">No active task</h3>
              <p className="mt-1.5 text-[12.5px] text-[rgb(var(--text-muted))]">
                Start a task to track it here and keep your focus in one place.
              </p>
              <GlassButton variant="outline" size="sm" className="mt-3.5" onClick={() => navigate('/tasks')}>
                Pick something to work on
              </GlassButton>
            </GlassCard>
          )}

          <PomodoroCard taskTitle={activeTask?.title} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        {/* Upcoming */}
        <GlassCard hover={false}>
          <div className="mb-3.5 flex items-center justify-between">
            <h3 className="font-display text-[15px] font-semibold">Upcoming</h3>
            <button onClick={() => navigate('/tasks')} className="text-[12px] text-primary-400 hover:text-primary-300">
              View all
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[rgb(var(--text-muted))]">Nothing scheduled ahead.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((t) => {
                const cat = categoryMeta(t.category);
                const Icon = cat.icon;
                const due = relativeDue(t.due_date);
                return (
                  <li key={t.task_id}>
                    <button
                      onClick={() => openEdit(t)}
                      className="flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition hover:bg-white/[0.07]"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px]" style={{ background: `${t.color}22`, color: t.color }}>
                        <Icon size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{t.title}</span>
                        <span className="block text-[11px] text-[rgb(var(--text-muted))]">{cat.label}</span>
                      </span>
                      <span
                        className="shrink-0 text-[11.5px] font-medium"
                        style={{ color: due.tone === 'late' ? '#EF4444' : due.tone === 'soon' ? '#F59E0B' : 'rgb(var(--text-muted))' }}
                      >
                        {due.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>

        {/* Activity */}
        <GlassCard hover={false}>
          <h3 className="mb-3.5 font-display text-[15px] font-semibold">Recent activity</h3>
          {activity.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[rgb(var(--text-muted))]">No activity yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {activity.slice(0, 8).map((a) => (
                <li key={a.activity_id} className="flex items-start gap-3">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{
                      background: a.action === 'completed' ? '#22C55E' : a.action === 'deleted' ? '#EF4444' : '#60A5FA',
                      boxShadow: '0 0 8px currentColor',
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px]">
                      <span className="font-medium capitalize">{a.action}</span>
                      {a.title ? <span className="text-[rgb(var(--text-muted))]"> · {a.title}</span> : null}
                    </span>
                    <span className="block text-[10.5px] text-[rgb(var(--text-muted))]">
                      {format(new Date(a.created_at), 'dd MMM · h:mm a')}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
