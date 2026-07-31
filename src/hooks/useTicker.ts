import { useEffect, useState } from 'react';

const subscribers = new Set<() => void>();
let timer: number | undefined;

/**
 * One interval for the whole app.
 *
 * Every TaskCard used to own a `setInterval(…, 1000)` that forced a re-render
 * each second. With 200 cards on screen that is 200 renders per second and a
 * permanently busy main thread — the single biggest source of "the deployed
 * app feels laggy". Now one 30s tick fans out to every subscriber, and cards
 * that do not need a live countdown never subscribe at all.
 */
export function useTicker(enabled = true, intervalMs = 30_000) {
  const [, bump] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const fn = () => bump((n) => n + 1);
    subscribers.add(fn);

    if (timer === undefined) {
      timer = window.setInterval(() => {
        subscribers.forEach((s) => s());
      }, intervalMs);
    }

    return () => {
      subscribers.delete(fn);
      if (subscribers.size === 0 && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };
  }, [enabled, intervalMs]);
}
