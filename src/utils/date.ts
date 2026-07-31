import {
  addDays, differenceInCalendarDays, endOfMonth, endOfWeek, format, isAfter, isSameDay,
  isValid, parseISO, startOfMonth, startOfWeek,
} from 'date-fns';

export const todayISO = () => format(new Date(), 'yyyy-MM-dd');

export const toDate = (iso?: string | null): Date | null => {
  if (!iso) return null;
  const d = parseISO(iso);
  return isValid(d) ? d : null;
};

export const fmtDate = (iso?: string | null, pattern = 'dd MMM yyyy') => {
  const d = toDate(iso);
  return d ? format(d, pattern) : '—';
};

export const fmtTime = (t?: string | null) => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return format(d, 'h:mm a');
};

/** "Today", "Tomorrow", "Overdue by 2d", or a formatted date. */
export function relativeDue(iso?: string | null): { label: string; tone: 'ok' | 'soon' | 'late' } {
  const d = toDate(iso);
  if (!d) return { label: 'No due date', tone: 'ok' };
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === 0) return { label: 'Today', tone: 'soon' };
  if (diff === 1) return { label: 'Tomorrow', tone: 'soon' };
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, tone: 'late' };
  if (diff <= 6) return { label: format(d, 'EEEE'), tone: 'ok' };
  return { label: format(d, 'dd MMM'), tone: 'ok' };
}

/** Milliseconds remaining until a task's due date + start time. */
export function msUntil(due?: string | null, time?: string | null): number | null {
  const d = toDate(due);
  if (!d) return null;
  if (time) {
    const [h, m] = time.split(':').map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
  } else {
    d.setHours(23, 59, 59, 999);
  }
  return d.getTime() - Date.now();
}

export function countdown(ms: number): string {
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 86_400_000);
  const h = Math.floor((abs % 86_400_000) / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  const s = Math.floor((abs % 60_000) / 1000);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function monthMatrix(cursor: Date): Date[] {
  const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
  const out: Date[] = [];
  let d = start;
  while (!isAfter(d, end)) {
    out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

export function weekDays(cursor: Date): Date[] {
  const start = startOfWeek(cursor, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const minutesToHuman = (min?: number | null) => {
  if (!min || min <= 0) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};

export { format, isSameDay, addDays, startOfWeek, startOfMonth };
