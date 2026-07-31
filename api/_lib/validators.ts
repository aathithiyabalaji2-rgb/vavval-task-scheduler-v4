import { z } from 'zod';
import { badRequest } from './http';

export const CATEGORIES = [
  'study', 'assignment', 'exam', 'project', 'personal',
  'meeting', 'coding', 'revision', 'research', 'other',
] as const;
export const PRIORITIES = ['high', 'medium', 'low'] as const;
export const STATUSES = ['pending', 'in_progress', 'completed', 'archived'] as const;
export const REPEATS = ['none', 'daily', 'weekly', 'monthly'] as const;

const time = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  institution: z.string().trim().max(120).optional(),
  invite_code: z.string().trim().max(40).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional().default(false),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().max(4000).optional().default(''),
  category: z.enum(CATEGORIES).default('study'),
  priority: z.enum(PRIORITIES).default('medium'),
  status: z.enum(STATUSES).default('pending'),
  due_date: date.nullable().optional(),
  start_time: time.nullable().optional(),
  end_time: time.nullable().optional(),
  estimated_duration: z.number().int().min(0).max(24 * 60).nullable().optional(),
  reminder: z.number().int().min(0).max(10080).nullable().optional(),
  repeat_rule: z.enum(REPEATS).default('none'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#8B5CF6'),
  notes: z.string().max(4000).optional().default(''),
  attachment: z.string().url().nullable().optional(),
  progress: z.number().int().min(0).max(100).default(0),
  is_pinned: z.boolean().default(false),
  is_favorite: z.boolean().default(false),
});

export const taskUpdateSchema = taskCreateSchema.partial().extend({
  is_archived: z.boolean().optional(),
});

export function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const res = schema.safeParse(input);
  if (!res.success) {
    const details = res.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    throw badRequest(details[0]?.message ?? 'Invalid input', details);
  }
  return res.data;
}
