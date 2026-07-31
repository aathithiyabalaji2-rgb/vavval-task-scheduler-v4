import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ApiError, syncApi } from '@/services/api';

export type SyncState = 'live' | 'checking' | 'offline' | 'paused' | 'local';

const KEYS = ['tasks', 'dashboard', 'analytics', 'history'];

/**
 * Keeps two devices on the same data.
 *
 * Vercel functions are request/response, so there is no socket to hold open.
 * Instead every client polls a one-row version stamp and only refetches the
 * real endpoints when it moves. The poll stops entirely while the tab is
 * hidden — a phone in your pocket must not wake a lambda every five seconds —
 * and fires immediately on focus, so switching back to a device shows fresh
 * data before you have finished looking at it.
 *
 * `paused` is how the caller says "the user is mid-edit". Refetching a list
 * out from under an open form is exactly how edits get lost, so while paused
 * the stamp is still read but nothing is invalidated; the pending change is
 * flushed the moment the form closes.
 */
export function useLiveSync({
  enabled = true,
  paused = false,
  intervalMs = 6_000,
  onRevoked,
}: {
  enabled?: boolean;
  paused?: boolean;
  intervalMs?: number;
  /** Called when the server says this account is suspended or gone. */
  onRevoked?: (reason: string) => void;
} = {}) {
  const qc = useQueryClient();
  const [state, setState] = useState<SyncState>('checking');
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const stamp = useRef<string | null>(null);
  const dirty = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const refresh = useCallback(() => {
    dirty.current = false;
    KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    setLastSync(new Date());
  }, [qc]);

  const check = useCallback(async () => {
    if (!navigator.onLine) return setState('offline');
    try {
      const res = await syncApi.stamp();
      if (res === null) return setState('local');

      const changed = stamp.current !== null && stamp.current !== res.stamp;
      stamp.current = res.stamp;
      setState(pausedRef.current ? 'paused' : 'live');
      if (!changed) return;

      if (pausedRef.current) dirty.current = true;
      else refresh();
    } catch (e) {
      // The poll doubles as the revocation channel: a JWT stays valid until it
      // expires, so this is how a suspended session finds out.
      if (e instanceof ApiError && (e.code === 'suspended' || e.code === 'account_gone')) {
        toast.error(e.message, { duration: 8000 });
        onRevoked?.(e.message);
        return;
      }
      setState('offline');
    }
  }, [refresh, onRevoked]);

  // Flush a change that landed while the user was mid-edit.
  useEffect(() => {
    if (!paused && dirty.current) refresh();
  }, [paused, refresh]);

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;

    const start = () => {
      window.clearInterval(timer);
      void check();
      timer = window.setInterval(check, intervalMs);
    };
    const stop = () => window.clearInterval(timer);

    const onVisibility = () => (document.hidden ? stop() : start());
    const onOnline = () => start();
    const onOffline = () => { stop(); setState('offline'); };

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [enabled, intervalMs, check]);

  return { state, lastSync, checkNow: check };
}
