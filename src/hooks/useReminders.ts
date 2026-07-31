import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import type { Task } from '@/types';
import { msUntil } from '@/utils/date';

const FIRED = new Set<string>();

/** Browser + in-app reminders for upcoming and overdue tasks. Checks every 30s. */
export function useReminders(tasks: Task[], enabled: boolean) {
  const ref = useRef(tasks);
  ref.current = tasks;

  useEffect(() => {
    if (!enabled) return;
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }

    const notify = (title: string, body: string) => {
      toast(`${title} — ${body}`, { icon: '⏰', duration: 7000 });
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(title, { body, icon: '/favicon.svg', tag: title });
        } catch {
          /* some browsers block constructor use outside SW */
        }
      }
    };

    const check = () => {
      const now = Date.now();
      for (const t of ref.current) {
        if (t.status === 'completed' || t.is_deleted || t.is_archived) continue;

        const until = msUntil(t.due_date, t.start_time);
        if (until === null) continue;

        const lead = (t.reminder ?? 15) * 60_000;
        const reminderKey = `r:${t.task_id}:${t.updated_at}`;
        if (until > 0 && until <= lead && !FIRED.has(reminderKey)) {
          FIRED.add(reminderKey);
          notify(t.title, `Starts in ${Math.max(1, Math.round(until / 60_000))} min`);
        }

        const overdueKey = `o:${t.task_id}:${t.updated_at}`;
        if (until < 0 && until > -6 * 3_600_000 && !FIRED.has(overdueKey)) {
          FIRED.add(overdueKey);
          notify(t.title, 'This task is now overdue');
        }
      }
      void now;
    };

    check();
    const id = window.setInterval(check, 30_000);
    return () => window.clearInterval(id);
  }, [enabled]);
}
