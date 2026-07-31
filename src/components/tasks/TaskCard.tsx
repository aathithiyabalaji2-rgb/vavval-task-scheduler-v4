import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive, ArchiveRestore, Check, ChevronDown, Clock, Copy, GripVertical, Heart, Paperclip,
  Pencil, Pin, RotateCcw, Timer, Trash2,
} from 'lucide-react';
import { memo, useState } from 'react';
import { useTicker } from '@/hooks/useTicker';
import { categoryMeta, priorityMeta, statusMeta } from '@/constants';
import type { Task } from '@/types';
import { countdown, fmtDate, fmtTime, minutesToHuman, msUntil, relativeDue } from '@/utils/date';
import { cn } from '@/utils/cn';
import { Badge, ProgressBar, Tooltip } from '@/components/ui';

export interface TaskCardActions {
  onToggleComplete: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onAction: (t: Task, action: string) => void;
  onDuplicate?: (t: Task) => void;
  onTimer?: (t: Task) => void;
}

/**
 * Live countdown.
 *
 * Subscribes to the shared 30s ticker rather than owning a 1s interval, and
 * only for tasks inside a 48h window — a task due in three weeks does not need
 * to re-render at all.
 */
function Countdown({ task }: { task: Task }) {
  const initial = msUntil(task.due_date, task.start_time);
  const live = initial !== null && task.status !== 'completed' && initial < 48 * 3_600_000;
  useTicker(live);

  const ms = msUntil(task.due_date, task.start_time);
  if (ms === null || task.status === 'completed') return null;
  const late = ms < 0;
  return (
    <span
      className={cn('inline-flex items-center gap-1 text-[11.5px] font-medium tabular-nums')}
      style={{ color: late ? '#EF4444' : ms < 3_600_000 ? '#F59E0B' : 'rgb(var(--text-muted))' }}
    >
      <Timer size={12} />
      {late ? `${countdown(ms)} late` : `${countdown(ms)} left`}
    </span>
  );
}

function TaskCardBase({
  task, actions, selectable, selected, onSelect, dragHandle, compact,
}: {
  task: Task;
  actions: TaskCardActions;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
  dragHandle?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cat = categoryMeta(task.category);
  const pri = priorityMeta(task.priority);
  const st = statusMeta(task.status);
  const due = relativeDue(task.due_date);
  const Icon = cat.icon;
  const done = task.status === 'completed';

  return (
    /* `layout` is gone on purpose: framer measures every laid-out node on
       every commit, so a 200-card grid paid a full layout pass per render.
       Enter/exit is now a plain opacity fade the compositor handles alone. */
    <motion.article
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.18 }}
      className={cn(
        'glass glass-sheen glass-hover cv-auto group relative overflow-hidden',
        compact ? 'p-3.5' : 'p-4 sm:p-5',
        done && 'opacity-70',
        selected && 'border-primary/60 bg-primary/[0.08]',
      )}
      style={{ borderLeft: `3px solid ${task.color || cat.color}` }}
    >
      {task.is_pinned && (
        <span
          className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-bl-2xl bg-primary-500/25 text-primary-400"
          title="Pinned"
        >
          <Pin size={12} />
        </span>
      )}

      <div className="flex items-start gap-3">
        {dragHandle && (
          <span className="mt-1 hidden cursor-grab text-[rgb(var(--text-muted))]/60 transition group-hover:text-[rgb(var(--text-muted))] active:cursor-grabbing sm:block">
            <GripVertical size={16} />
          </span>
        )}

        {selectable ? (
          <input
            type="checkbox"
            checked={Boolean(selected)}
            onChange={(e) => onSelect?.(task.task_id, e.target.checked)}
            className="mt-1.5 h-4 w-4 shrink-0 cursor-pointer accent-[#8B5CF6]"
            aria-label={`Select ${task.title}`}
          />
        ) : null}

        {/* Complete toggle */}
        <button
          onClick={() => actions.onToggleComplete(task)}
          aria-label={done ? 'Reopen task' : 'Mark complete'}
          className={cn(
            'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-all duration-300 active:scale-90',
            done ? 'border-success bg-success text-white' : 'border-white/25 hover:border-success hover:bg-success/20',
          )}
          style={done ? { boxShadow: '0 0 18px -3px rgba(34,197,94,.9)' } : undefined}
        >
          <AnimatePresence>
            {done && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                <Check size={13} strokeWidth={3.2} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <button onClick={() => setOpen((v) => !v)} className="min-w-0 flex-1 text-left">
              <h3
                className={cn(
                  'truncate font-display text-[14.5px] font-semibold leading-snug transition-colors',
                  done && 'text-[rgb(var(--text-muted))] line-through',
                )}
              >
                {task.title}
              </h3>
            </button>
            <button
              onClick={() => setOpen((v) => !v)}
              className="shrink-0 rounded-lg p-1 text-[rgb(var(--text-muted))] transition hover:bg-white/10"
              aria-label={open ? 'Collapse' : 'Expand'}
            >
              <ChevronDown size={15} className={cn('transition-transform duration-300', open && 'rotate-180')} />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge color={cat.color} icon={<Icon size={11} />} size="sm">{cat.label}</Badge>
            <Badge color={pri.color} dot size="sm">{pri.label}</Badge>
            <Badge color={st.color} size="sm">{st.label}</Badge>
            {task.is_favorite && <Badge color="#F472B6" icon={<Heart size={10} />} size="sm">Favourite</Badge>}
            {task.attachment && (
              <a href={task.attachment} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                <Badge color="#94A3B8" icon={<Paperclip size={10} />} size="sm">File</Badge>
              </a>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-[rgb(var(--text-muted))]">
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: due.tone === 'late' ? '#EF4444' : due.tone === 'soon' ? '#F59E0B' : undefined }}
            >
              <Clock size={12} /> {due.label}
            </span>
            {task.start_time && (
              <span>
                {fmtTime(task.start_time)}
                {task.end_time ? ` – ${fmtTime(task.end_time)}` : ''}
              </span>
            )}
            {task.estimated_duration ? <span>{minutesToHuman(task.estimated_duration)}</span> : null}
            <Countdown task={task} />
          </div>

          {task.progress > 0 && !done && (
            <div className="mt-3 flex items-center gap-2.5">
              <ProgressBar value={task.progress} color={task.color} height={5} className="flex-1" />
              <span className="text-[11px] font-semibold tabular-nums" style={{ color: task.color }}>
                {task.progress}%
              </span>
            </div>
          )}

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-3.5 space-y-2.5 border-t border-white/10 pt-3.5">
                  {task.description && (
                    <p className="text-[13px] leading-relaxed text-[rgb(var(--text-muted))]">{task.description}</p>
                  )}
                  {task.notes && (
                    <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] text-[rgb(var(--text-muted))]">
                      <span className="font-medium text-[rgb(var(--text))]">Notes · </span>
                      {task.notes}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-[rgb(var(--text-muted))]">
                    <span>Due {fmtDate(task.due_date)}</span>
                    <span>Created {fmtDate(task.created_at, 'dd MMM')}</span>
                    {task.repeat_rule !== 'none' && <span className="capitalize">Repeats {task.repeat_rule}</span>}
                    {task.reminder != null && <span>Reminder {task.reminder}m before</span>}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-1 opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
        {actions.onTimer && !done && (
          <Tooltip label="Focus timer">
            <button onClick={() => actions.onTimer?.(task)} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-secondary-400">
              <Timer size={15} />
            </button>
          </Tooltip>
        )}
        <Tooltip label={task.is_pinned ? 'Unpin' : 'Pin'}>
          <button onClick={() => actions.onAction(task, 'pin')} className={cn('rounded-lg p-1.5 transition hover:bg-white/10', task.is_pinned ? 'text-primary-400' : 'text-[rgb(var(--text-muted))] hover:text-primary-400')}>
            <Pin size={15} />
          </button>
        </Tooltip>
        <Tooltip label={task.is_favorite ? 'Remove favourite' : 'Favourite'}>
          <button onClick={() => actions.onAction(task, 'favorite')} className={cn('rounded-lg p-1.5 transition hover:bg-white/10', task.is_favorite ? 'text-pink-400' : 'text-[rgb(var(--text-muted))] hover:text-pink-400')}>
            <Heart size={15} fill={task.is_favorite ? 'currentColor' : 'none'} />
          </button>
        </Tooltip>
        {actions.onDuplicate && (
          <Tooltip label="Duplicate">
            <button onClick={() => actions.onDuplicate?.(task)} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-[rgb(var(--text))]">
              <Copy size={15} />
            </button>
          </Tooltip>
        )}
        <Tooltip label="Edit">
          <button onClick={() => actions.onEdit(task)} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-secondary-400">
            <Pencil size={15} />
          </button>
        </Tooltip>
        {task.is_deleted ? (
          <Tooltip label="Restore">
            <button onClick={() => actions.onAction(task, 'restore')} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-success">
              <RotateCcw size={15} />
            </button>
          </Tooltip>
        ) : (
          <Tooltip label={task.is_archived ? 'Unarchive' : 'Archive'}>
            <button onClick={() => actions.onAction(task, task.is_archived ? 'unarchive' : 'archive')} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-accent">
              {task.is_archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
            </button>
          </Tooltip>
        )}
        <Tooltip label="Delete">
          <button onClick={() => actions.onDelete(task)} className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-danger/15 hover:text-danger">
            <Trash2 size={15} />
          </button>
        </Tooltip>
      </div>
    </motion.article>
  );
}

export const TaskCard = memo(TaskCardBase);
export default TaskCard;
