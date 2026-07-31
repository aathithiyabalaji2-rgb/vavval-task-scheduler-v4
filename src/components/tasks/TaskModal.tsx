import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus, Paperclip, PencilLine } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  COLOR_TAGS, CATEGORIES, PRIORITIES, REMINDERS, REPEATS, STATUSES, categoryMeta,
} from '@/constants';
import type { Task, TaskInput } from '@/types';
import { todayISO } from '@/utils/date';
import { cn } from '@/utils/cn';
import {
  GlassButton, GlassInput, GlassSelect, GlassTextarea, Modal, ProgressBar,
} from '@/components/ui';

const schema = z.object({
  title: z.string().trim().min(1, 'Give your task a title').max(160),
  description: z.string().max(4000).optional(),
  category: z.enum(['study', 'assignment', 'exam', 'project', 'personal', 'meeting', 'coding', 'revision', 'research', 'other']),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['pending', 'in_progress', 'completed', 'archived']),
  due_date: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  estimated_duration: z.number().int().min(0).max(1440).optional(),
  reminder: z.number().int().min(0).max(10080).optional(),
  repeat_rule: z.enum(['none', 'daily', 'weekly', 'monthly']),
  color: z.string(),
  notes: z.string().max(4000).optional(),
  attachment: z.string().optional(),
  progress: z.number().int().min(0).max(100),
}).refine((v) => !v.start_time || !v.end_time || v.end_time > v.start_time, {
  message: 'End time must be after the start time',
  path: ['end_time'],
});

type FormValues = z.infer<typeof schema>;

const empty = (date?: string): FormValues => ({
  title: '', description: '', category: 'study', priority: 'medium', status: 'pending',
  due_date: date ?? todayISO(), start_time: '', end_time: '', estimated_duration: 60,
  reminder: 15, repeat_rule: 'none', color: '#8B5CF6', notes: '', attachment: '', progress: 0,
});

export default function TaskModal({
  open, onClose, onSubmit, task, defaultDate, saving,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: TaskInput) => void | Promise<void>;
  task?: Task | null;
  defaultDate?: string;
  saving?: boolean;
}) {
  const editing = Boolean(task);
  const {
    register, handleSubmit, reset, watch, setValue, formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty(defaultDate) });

  useEffect(() => {
    if (!open) return;
    reset(
      task
        ? {
            title: task.title,
            description: task.description ?? '',
            category: task.category,
            priority: task.priority,
            status: task.status,
            due_date: task.due_date ?? '',
            start_time: task.start_time ?? '',
            end_time: task.end_time ?? '',
            estimated_duration: task.estimated_duration ?? 60,
            reminder: task.reminder ?? 15,
            repeat_rule: task.repeat_rule,
            color: task.color || '#8B5CF6',
            notes: task.notes ?? '',
            attachment: task.attachment ?? '',
            progress: task.progress ?? 0,
          }
        : empty(defaultDate),
    );
  }, [open, task, defaultDate, reset]);

  const color = watch('color');
  const category = watch('category');
  const progress = watch('progress');

  const submit = handleSubmit(async (values) => {
    await onSubmit({
      ...values,
      description: values.description ?? '',
      notes: values.notes ?? '',
      due_date: values.due_date || null,
      start_time: values.start_time || null,
      end_time: values.end_time || null,
      attachment: values.attachment ? values.attachment : null,
      estimated_duration: values.estimated_duration ?? null,
      reminder: values.reminder ?? null,
    } as TaskInput);
  });

  const Icon = categoryMeta(category).icon;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={editing ? <PencilLine size={19} /> : <CalendarPlus size={19} />}
      title={editing ? 'Edit task' : 'Create a new task'}
      subtitle={editing ? task?.title : 'Plan Today. Achieve Tomorrow.'}
      footer={
        <>
          <GlassButton variant="ghost" onClick={onClose} type="button">
            Cancel
          </GlassButton>
          <GlassButton variant="primary" loading={saving} onClick={() => submit()}>
            {editing ? 'Save changes' : 'Schedule task'}
          </GlassButton>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <GlassInput
          label="Task title"
          placeholder="e.g. Finish Operating Systems assignment"
          autoFocus
          error={errors.title?.message}
          {...register('title')}
        />

        <GlassTextarea
          label="Description"
          rows={3}
          placeholder="What exactly needs to be done?"
          error={errors.description?.message}
          {...register('description')}
        />

        {/* Category picker */}
        <div className="space-y-2">
          <p className="text-[12.5px] font-medium text-[rgb(var(--text-muted))]">Category</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = c.value === category;
              const CIcon = c.icon;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => {
                    setValue('category', c.value, { shouldDirty: true });
                    setValue('color', c.color, { shouldDirty: true });
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all duration-300 active:scale-95',
                    active ? 'text-white' : 'border-white/12 bg-white/[0.05] text-[rgb(var(--text-muted))] hover:border-white/25',
                  )}
                  style={active ? { borderColor: `${c.color}88`, background: `${c.color}2e`, color: c.color, boxShadow: `0 0 22px -8px ${c.color}` } : undefined}
                >
                  <CIcon size={14} /> {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <GlassSelect label="Priority" options={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))} {...register('priority')} />
          <GlassSelect label="Status" options={STATUSES.map((s) => ({ value: s.value, label: s.label }))} {...register('status')} />
          <GlassSelect label="Repeat" options={REPEATS.map((r) => ({ value: r.value, label: r.label }))} {...register('repeat_rule')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <GlassInput label="Due date" type="date" error={errors.due_date?.message} {...register('due_date')} />
          <GlassInput label="Start time" type="time" error={errors.start_time?.message} {...register('start_time')} />
          <GlassInput label="End time" type="time" error={errors.end_time?.message} {...register('end_time')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <GlassInput
            label="Estimated duration (minutes)"
            type="number"
            min={0}
            max={1440}
            step={5}
            error={errors.estimated_duration?.message}
            {...register('estimated_duration', { valueAsNumber: true })}
          />
          <GlassSelect
            label="Reminder"
            options={REMINDERS.map((r) => ({ value: r.value, label: r.label }))}
            {...register('reminder', { setValueAs: (v) => (v === '' || v === undefined ? undefined : Number(v)) })}
          />
        </div>

        {/* Colour tag */}
        <div className="space-y-2">
          <p className="text-[12.5px] font-medium text-[rgb(var(--text-muted))]">Colour tag</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {COLOR_TAGS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                onClick={() => setValue('color', c, { shouldDirty: true })}
                className={cn(
                  'h-8 w-8 rounded-full border-2 transition-all duration-300 active:scale-90',
                  color === c ? 'scale-110 border-white' : 'border-white/20 hover:scale-105',
                )}
                style={{ background: c, boxShadow: color === c ? `0 0 20px ${c}` : undefined }}
              />
            ))}
            <span className="ml-1 inline-flex items-center gap-2 text-[12px] text-[rgb(var(--text-muted))]">
              <Icon size={15} style={{ color }} /> preview
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-medium text-[rgb(var(--text-muted))]">Progress</p>
            <span className="text-[12.5px] font-semibold" style={{ color }}>{progress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="w-full accent-[#8B5CF6]"
            {...register('progress', { valueAsNumber: true })}
          />
          <ProgressBar value={Number(progress) || 0} color={color} height={6} />
        </div>

        <GlassInput
          label="Attachment URL"
          placeholder="https://drive.google.com/…"
          icon={<Paperclip size={15} />}
          hint="Paste a link to notes, a PDF or a Cloudinary upload."
          error={errors.attachment?.message}
          {...register('attachment')}
        />

        <GlassTextarea label="Notes" rows={2} placeholder="Anything else worth remembering…" {...register('notes')} />
      </form>
    </Modal>
  );
}
