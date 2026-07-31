import {
  BookOpen, FileText, GraduationCap, FolderKanban, User, Users,
  Code2, RefreshCw, Microscope, Shapes, type LucideIcon,
} from 'lucide-react';
import type { RepeatRule, TaskCategory, TaskPriority, TaskStatus } from '@/types';

export const APP_NAME = 'VAVVAL S.O';
export const MODULE_NAME = 'Task Scheduler';
export const TAGLINE = 'Plan Today. Achieve Tomorrow.';

export interface CategoryMeta {
  value: TaskCategory;
  label: string;
  icon: LucideIcon;
  color: string;
  soft: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { value: 'study',      label: 'Study',      icon: BookOpen,       color: '#8B5CF6', soft: 'rgba(139,92,246,0.16)' },
  { value: 'assignment', label: 'Assignment', icon: FileText,       color: '#60A5FA', soft: 'rgba(96,165,250,0.16)' },
  { value: 'exam',       label: 'Exam',       icon: GraduationCap,  color: '#EF4444', soft: 'rgba(239,68,68,0.16)'  },
  { value: 'project',    label: 'Project',    icon: FolderKanban,   color: '#F9A826', soft: 'rgba(249,168,38,0.16)' },
  { value: 'personal',   label: 'Personal',   icon: User,           color: '#22C55E', soft: 'rgba(34,197,94,0.16)'  },
  { value: 'meeting',    label: 'Meeting',    icon: Users,          color: '#06B6D4', soft: 'rgba(6,182,212,0.16)'  },
  { value: 'coding',     label: 'Coding',     icon: Code2,          color: '#A78BFA', soft: 'rgba(167,139,250,0.16)'},
  { value: 'revision',   label: 'Revision',   icon: RefreshCw,      color: '#F472B6', soft: 'rgba(244,114,182,0.16)'},
  { value: 'research',   label: 'Research',   icon: Microscope,     color: '#34D399', soft: 'rgba(52,211,153,0.16)' },
  { value: 'other',      label: 'Other',      icon: Shapes,         color: '#94A3B8', soft: 'rgba(148,163,184,0.16)'},
];

export const categoryMeta = (c: TaskCategory): CategoryMeta =>
  CATEGORIES.find((x) => x.value === c) ?? CATEGORIES[CATEGORIES.length - 1];

export const PRIORITIES: { value: TaskPriority; label: string; color: string; glow: string }[] = [
  { value: 'high',   label: 'High',   color: '#EF4444', glow: 'rgba(239,68,68,0.45)' },
  { value: 'medium', label: 'Medium', color: '#F59E0B', glow: 'rgba(245,158,11,0.45)' },
  { value: 'low',    label: 'Low',    color: '#22C55E', glow: 'rgba(34,197,94,0.42)' },
];

export const priorityMeta = (p: TaskPriority) => PRIORITIES.find((x) => x.value === p) ?? PRIORITIES[1];

export const STATUSES: { value: TaskStatus; label: string; color: string }[] = [
  { value: 'pending',     label: 'Pending',     color: '#94A3B8' },
  { value: 'in_progress', label: 'In Progress', color: '#60A5FA' },
  { value: 'completed',   label: 'Completed',   color: '#22C55E' },
  { value: 'archived',    label: 'Archived',    color: '#64748B' },
];

export const statusMeta = (s: TaskStatus) => STATUSES.find((x) => x.value === s) ?? STATUSES[0];

export const REPEATS: { value: RepeatRule; label: string }[] = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
];

export const REMINDERS = [
  { value: 0, label: 'At start time' },
  { value: 5, label: '5 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
];

export const COLOR_TAGS = ['#8B5CF6', '#60A5FA', '#F9A826', '#22C55E', '#EF4444', '#F472B6', '#06B6D4', '#94A3B8'];

export const SORT_OPTIONS = [
  { value: 'due_date', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'alphabetical', label: 'A → Z' },
  { value: 'updated', label: 'Recently updated' },
] as const;
