import type { Task, TaskInput } from '@/types';

/** Fields a user can author — everything else is owned by the database. */
export function toTaskInput(task: Task, overrides: Partial<TaskInput> = {}): TaskInput {
  return {
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    status: task.status,
    due_date: task.due_date,
    start_time: task.start_time,
    end_time: task.end_time,
    estimated_duration: task.estimated_duration,
    reminder: task.reminder,
    repeat_rule: task.repeat_rule,
    color: task.color,
    notes: task.notes,
    attachment: task.attachment,
    progress: task.progress,
    is_pinned: task.is_pinned,
    is_favorite: task.is_favorite,
    ...overrides,
  };
}

/** A clean copy of a task, ready to be created as a new one. */
export const duplicateOf = (task: Task): TaskInput =>
  toTaskInput(task, { title: `${task.title} (copy)`, status: 'pending', progress: 0, is_pinned: false });
