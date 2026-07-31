import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { THEMES, type ThemeName } from '@/constants/themes';

/** Visual effort tier. Drives blur, decorative motion and list animations. */
export type Fx = 'high' | 'balanced' | 'lite';
export type ViewMode = 'list' | 'board';

interface Prefs {
  theme: ThemeName;
  fx: Fx;
  sidebarCollapsed: boolean;
  notifications: boolean;
  sound: boolean;
  confetti: boolean;
  density: 'comfortable' | 'compact';
  taskView: ViewMode;
}

/**
 * Guess how much visual effort this device can afford.
 * Cheap heuristics only — no benchmarking, runs once before first paint.
 */
function detectFx(): Fx {
  if (typeof window === 'undefined') return 'balanced';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'lite';
  if (nav.connection?.saveData) return 'lite';

  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  if (memory <= 4 || cores <= 4) return 'lite';
  if (coarse || memory <= 6 || cores <= 8) return 'balanced';
  return 'high';
}

const DEFAULTS: Omit<Prefs, 'fx'> = {
  theme: 'midnight',
  sidebarCollapsed: false,
  notifications: true,
  sound: false,
  confetti: true,
  density: 'comfortable',
  taskView: 'list',
};

const KEY = 'vavval.prefs';

interface UIValue extends Prefs {
  set: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  cycleTheme: () => void;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (v: boolean) => void;
  focusMode: boolean;
  toggleFocusMode: () => void;
  /** True when decorative and list animations should be skipped entirely. */
  reduceMotion: boolean;
}

const Ctx = createContext<UIValue | null>(null);

/** LocalStorage here is intentional: UI preferences only, never task data. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Prefs>;
      return { ...DEFAULTS, fx: saved.fx ?? detectFx(), ...saved };
    } catch {
      return { ...DEFAULTS, fx: detectFx() };
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(prefs));
    const root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.fx = prefs.fx;
    // Tailwind's `dark:` variants stay on for every palette except Frost.
    root.classList.toggle('dark', prefs.theme !== 'frost');
    root.classList.toggle('light', prefs.theme === 'frost');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        prefs.theme === 'frost' ? '#eef1f8' : prefs.theme === 'black' ? '#000000' : '#060812',
      );
  }, [prefs]);

  useEffect(() => {
    document.documentElement.dataset.focus = focusMode ? 'on' : 'off';
  }, [focusMode]);

  const set = useCallback<UIValue['set']>(
    (key, value) => setPrefs((p) => ({ ...p, [key]: value })),
    [],
  );
  const cycleTheme = useCallback(
    () =>
      setPrefs((p) => {
        const i = THEMES.findIndex((t) => t.value === p.theme);
        return { ...p, theme: THEMES[(i + 1) % THEMES.length].value };
      }),
    [],
  );
  const toggleSidebar = useCallback(
    () => setPrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed })),
    [],
  );
  const toggleFocusMode = useCallback(() => setFocusMode((v) => !v), []);

  const value = useMemo(
    () => ({
      ...prefs,
      set,
      cycleTheme,
      toggleSidebar,
      commandOpen,
      setCommandOpen,
      shortcutsOpen,
      setShortcutsOpen,
      focusMode,
      toggleFocusMode,
      reduceMotion: prefs.fx === 'lite',
    }),
    [prefs, set, cycleTheme, toggleSidebar, commandOpen, shortcutsOpen, focusMode, toggleFocusMode],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUI() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useUI must be used inside <UIProvider>');
  return ctx;
}
