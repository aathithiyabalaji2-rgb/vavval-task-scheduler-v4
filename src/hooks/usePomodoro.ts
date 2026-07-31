import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

export type PomoMode = 'focus' | 'short_break' | 'long_break';

const DURATIONS: Record<PomoMode, number> = {
  focus: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

export function usePomodoro() {
  const [mode, setMode] = useState<PomoMode>('focus');
  const [remaining, setRemaining] = useState(DURATIONS.focus);
  const [running, setRunning] = useState(false);
  const [rounds, setRounds] = useState(0);
  const tick = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (tick.current) window.clearInterval(tick.current);
    tick.current = null;
    setRunning(false);
  }, []);

  const switchMode = useCallback((next: PomoMode) => {
    stop();
    setMode(next);
    setRemaining(DURATIONS[next]);
  }, [stop]);

  const reset = useCallback(() => {
    stop();
    setRemaining(DURATIONS[mode]);
  }, [mode, stop]);

  const start = useCallback(() => {
    if (running) return;
    setRunning(true);
    tick.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(tick.current!);
          tick.current = null;
          setRunning(false);
          setRounds((n) => (mode === 'focus' ? n + 1 : n));
          toast.success(mode === 'focus' ? 'Focus block complete — take a break' : 'Break over — back to it', {
            icon: mode === 'focus' ? '✅' : '⚡',
          });
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  }, [mode, running]);

  useEffect(() => () => stop(), [stop]);

  const total = DURATIONS[mode];
  return {
    mode, setMode: switchMode, remaining, running, rounds,
    start, pause: stop, reset,
    progress: Math.round(((total - remaining) / total) * 100),
    label: `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`,
  };
}
