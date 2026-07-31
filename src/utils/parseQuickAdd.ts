import { addDays, format, nextDay, type Day } from 'date-fns';
import { CATEGORIES } from '@/constants';
import type { TaskCategory, TaskInput, TaskPriority } from '@/types';

export interface ParsedQuickAdd {
  input: TaskInput;
  /** Human-readable chips describing what was understood, for live preview. */
  tokens: { label: string; value: string; color?: string }[];
}

const WEEKDAYS: Record<string, Day> = {
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3, thursday: 4, thu: 4, thurs: 4,
  friday: 5, fri: 5, saturday: 6, sat: 6,
};

const PRIORITY_WORDS: Record<string, TaskPriority> = {
  '!high': 'high', '!h': 'high', '!urgent': 'high', '!1': 'high',
  '!medium': 'medium', '!med': 'medium', '!m': 'medium', '!2': 'medium',
  '!low': 'low', '!l': 'low', '!3': 'low',
};

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

/** "12", "12pm", "5:30pm", "17:00" → "HH:MM" (24h), or null. */
function parseClock(raw: string, meridiem?: string): string | null {
  const [hRaw, mRaw = '0'] = raw.split(':');
  let h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m) || h > 23 || m > 59) return null;
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Turns one line of plain English into a task.
 *
 *   "Physics revision tomorrow 6pm #study !high 90m"
 *   → title "Physics revision", due tomorrow, 18:00, study, high, 90 minutes
 *
 * Everything is optional and order-independent; whatever is left over after
 * the known tokens are stripped becomes the title.
 */
export function parseQuickAdd(text: string, now = new Date()): ParsedQuickAdd {
  const tokens: ParsedQuickAdd['tokens'] = [];
  let rest = ` ${text.trim()} `;

  /* Held on an object rather than in `let` bindings: these are written from
     inside callbacks, and TypeScript's control-flow analysis would otherwise
     narrow them back to their initial `null`. */
  const found: {
    due: string | null;
    time: string | null;
    category?: TaskCategory;
    priority?: TaskPriority;
    duration?: number;
  } = { due: null, time: null };

  const eat = (re: RegExp, take: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (!m) return;
    take(m);
    rest = rest.replace(re, ' ');
  };

  // #category
  eat(/\s#([a-z]+)\b/i, (m) => {
    const hit = CATEGORIES.find((c) => c.value.startsWith(m[1].toLowerCase()));
    if (hit) {
      found.category = hit.value;
      tokens.push({ label: 'Category', value: hit.label, color: hit.color });
    }
  });

  // !priority
  eat(/\s(![a-z0-9]+)\b/i, (m) => {
    const hit = PRIORITY_WORDS[m[1].toLowerCase()];
    if (hit) {
      found.priority = hit;
      tokens.push({
        label: 'Priority',
        value: hit,
        color: hit === 'high' ? '#EF4444' : hit === 'medium' ? '#F59E0B' : '#22C55E',
      });
    }
  });

  // durations: 90m / 2h / 1.5h
  eat(/\s(\d+(?:\.\d+)?)\s?(h|hr|hrs|hour|hours|m|min|mins|minutes)\b/i, (m) => {
    const n = Number(m[1]);
    found.duration = /^h/i.test(m[2]) ? Math.round(n * 60) : Math.round(n);
    tokens.push({ label: 'Duration', value: `${found.duration} min` });
  });

  // relative days
  eat(/\s(today|tonight|tomorrow|tmr)\b/i, (m) => {
    const w = m[1].toLowerCase();
    found.due = iso(w === 'tomorrow' || w === 'tmr' ? addDays(now, 1) : now);
    if (w === 'tonight') found.time = found.time ?? '20:00';
  });

  // "in 3 days" / "in 2 weeks"
  eat(/\sin\s(\d+)\s(day|days|week|weeks)\b/i, (m) => {
    const n = Number(m[1]) * (/week/i.test(m[2]) ? 7 : 1);
    found.due = iso(addDays(now, n));
  });

  // "next friday" / "friday"
  eat(/\s(?:(next)\s)?(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thu|friday|fri|saturday|sat)\b/i,
    (m) => {
      const day = WEEKDAYS[m[2].toLowerCase()];
      if (day === undefined) return;
      const target = nextDay(now, day);
      found.due = iso(m[1] ? addDays(target, 7) : target);
    });

  // explicit date: 12/03 or 2026-03-12
  eat(/\s(\d{4}-\d{2}-\d{2})\b/, (m) => {
    found.due = m[1];
  });

  // times: 6pm, 6:30 pm, 18:00, "at 9"
  eat(/\s(?:at\s)?(\d{1,2}(?::\d{2})?)\s?(am|pm)\b/i, (m) => {
    found.time = parseClock(m[1], m[2].toLowerCase()) ?? found.time;
  });
  if (!found.time) {
    eat(/\s(?:at\s)?(\d{1,2}:\d{2})\b/, (m) => {
      found.time = parseClock(m[1]) ?? found.time;
    });
  }

  if (found.due) tokens.unshift({ label: 'Due', value: found.due, color: '#60A5FA' });
  if (found.time) tokens.push({ label: 'Time', value: found.time, color: '#60A5FA' });

  const title = rest.replace(/\s+/g, ' ').trim();

  return {
    input: {
      title: title || 'Untitled task',
      due_date: found.due,
      start_time: found.time,
      category: found.category ?? 'other',
      priority: found.priority ?? 'medium',
      estimated_duration: found.duration ?? null,
    },
    tokens,
  };
}

export const QUICK_ADD_HINT =
  'Try: "Physics revision tomorrow 6pm #study !high 90m" — dates, times, #category, !priority and durations are all understood.';
