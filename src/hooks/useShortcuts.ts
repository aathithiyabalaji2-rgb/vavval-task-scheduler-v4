import { useEffect, useState } from 'react';

type Handlers = Record<string, (e: KeyboardEvent) => void>;

/**
 * Global keyboard shortcuts.
 * Keys are described as "mod+k", "n", "shift+/" — matched case-insensitively.
 * Ignored while typing in an input, textarea, select or contenteditable.
 */
export function useShortcuts(handlers: Handlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

      const parts: string[] = [];
      if (e.ctrlKey || e.metaKey) parts.push('mod');
      if (e.shiftKey) parts.push('shift');
      if (e.altKey) parts.push('alt');
      parts.push(e.key.toLowerCase());
      const combo = parts.join('+');

      const handler = handlers[combo];
      if (!handler) return;
      if (typing && !combo.includes('mod') && e.key !== 'Escape') return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlers, enabled]);
}

export function useDebounced<T>(value: T, delay = 280): T {
  return useDebouncedImpl(value, delay);
}

function useDebouncedImpl<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
