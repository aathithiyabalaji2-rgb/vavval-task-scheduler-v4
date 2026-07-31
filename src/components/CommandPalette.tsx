import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, BarChart3, CalendarDays, History, LayoutDashboard, ListChecks, Plus, Search, Settings,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { categoryMeta } from '@/constants';
import { useUI } from '@/contexts/UIContext';
import { useTaskModal } from '@/contexts/TaskModalContext';
import type { Task } from '@/types';
import { relativeDue } from '@/utils/date';
import { cn } from '@/utils/cn';

const PAGES = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Tasks', to: '/tasks', icon: ListChecks },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'History', to: '/history', icon: History },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function CommandPalette({ tasks }: { tasks: Task[] }) {
  const { commandOpen, setCommandOpen } = useUI();
  const { openCreate, openEdit } = useTaskModal();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setCursor(0);
    }
  }, [commandOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = PAGES.filter((p) => !q || p.label.toLowerCase().includes(q)).map((p) => ({
      kind: 'page' as const, id: p.to, label: p.label, icon: p.icon, page: p,
    }));
    const matches = tasks
      .filter((t) => !t.is_deleted && (!q || t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)))
      .slice(0, 8)
      .map((t) => ({ kind: 'task' as const, id: t.task_id, label: t.title, task: t }));
    const actions = [{ kind: 'action' as const, id: 'new', label: q ? `Create task "${query.trim()}"` : 'Create a new task' }];
    return [...actions, ...matches, ...pages];
  }, [query, tasks]);

  const run = (item: (typeof results)[number]) => {
    setCommandOpen(false);
    if (item.kind === 'action') openCreate();
    else if (item.kind === 'task') openEdit(item.task);
    else navigate(item.page.to);
  };

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => (c + 1) % results.length); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => (c - 1 + results.length) % results.length); }
      if (e.key === 'Enter' && results[cursor]) { e.preventDefault(); run(results[cursor]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {commandOpen && (
        <div className="fixed inset-0 z-[110] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-[#03040a]/75"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setCommandOpen(false)}
          />
          <motion.div
            className="glass-strong glass-sheen relative z-10 w-full max-w-2xl overflow-hidden p-0"
            initial={{ opacity: 0, y: -16, scale: 0.97, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
              <Search size={18} className="text-primary-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
                placeholder="Search tasks, jump to a page, or create something new…"
                className="w-full bg-transparent text-[15px] outline-none placeholder:text-[rgb(var(--text-muted))]/70"
              />
              <kbd className="hidden rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] sm:block">
                ESC
              </kbd>
            </div>

            <div className="no-scrollbar max-h-[52vh] overflow-y-auto p-2">
              {results.map((item, i) => {
                const active = i === cursor;
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => run(item)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-left transition',
                      active ? 'bg-white/[0.12]' : 'hover:bg-white/[0.07]',
                    )}
                  >
                    {item.kind === 'action' && (
                      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary-500/25 text-primary-400">
                        <Plus size={15} />
                      </span>
                    )}
                    {item.kind === 'page' && (
                      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/[0.08] text-secondary-400">
                        <item.icon size={15} />
                      </span>
                    )}
                    {item.kind === 'task' && (
                      <span
                        className="grid h-8 w-8 place-items-center rounded-[10px]"
                        style={{ background: `${item.task.color}26`, color: item.task.color }}
                      >
                        {(() => { const I = categoryMeta(item.task.category).icon; return <I size={15} />; })()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{item.label}</span>
                      {item.kind === 'task' && (
                        <span className="block text-[11.5px] text-[rgb(var(--text-muted))]">
                          {categoryMeta(item.task.category).label} · {relativeDue(item.task.due_date).label}
                        </span>
                      )}
                      {item.kind === 'page' && (
                        <span className="block text-[11.5px] text-[rgb(var(--text-muted))]">Go to page</span>
                      )}
                    </span>
                    {active && <ArrowRight size={15} className="text-[rgb(var(--text-muted))]" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 border-t border-white/10 px-5 py-2.5 text-[11px] text-[rgb(var(--text-muted))]">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>N new task</span>
              <span className="ml-auto">VAVVAL S.O</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
