import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import CommandPalette from '@/components/CommandPalette';
import LocalDataNotice from '@/components/LocalDataNotice';
import ShortcutsOverlay from '@/components/ShortcutsOverlay';
import { useAuth } from '@/contexts/AuthContext';
import { TaskModalProvider, useTaskModal } from '@/contexts/TaskModalContext';
import { useUI } from '@/contexts/UIContext';
import { useReminders } from '@/hooks/useReminders';
import { useLiveSync } from '@/hooks/useLiveSync';
import { useShortcuts } from '@/hooks/useShortcuts';
import { useTasks } from '@/hooks/useTasks';
import { cn } from '@/utils/cn';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your day at a glance — Plan Today. Achieve Tomorrow.' },
  '/tasks': { title: 'Task List', subtitle: 'Everything on your plate, sorted and searchable' },
  '/calendar': { title: 'Calendar', subtitle: 'Day, week, month and agenda views' },
  '/analytics': { title: 'Analytics', subtitle: 'Progress, study hours and completion trends' },
  '/history': { title: 'History', subtitle: 'Completed, archived and deleted tasks' },
  '/settings': { title: 'Settings', subtitle: 'Preferences, appearance and notifications' },
};

function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    notifications, setCommandOpen, setShortcutsOpen, focusMode, toggleFocusMode, reduceMotion,
  } = useUI();
  const { openCreate, isEditing } = useTaskModal();
  const [drawer, setDrawer] = useState(false);

  const { logout } = useAuth();

  /* Cross-device sync. `paused` while the task editor is open so a change
     arriving from the phone can never reset a half-finished form. */
  const sync = useLiveSync({
    paused: isEditing,
    onRevoked: async () => {
      await logout();
      navigate('/login', { replace: true });
    },
  });

  const { data } = useTasks({ scope: 'active', limit: 500 });
  const tasks = useMemo(() => data?.tasks ?? [], [data]);

  useReminders(tasks, notifications);

  useShortcuts(
    useMemo(
      () => ({
        'mod+k': () => setCommandOpen(true),
        'mod+/': () => setCommandOpen(true),
        n: () => openCreate(),
        f: () => toggleFocusMode(),
        '?': () => setShortcutsOpen(true),
        'shift+?': () => setShortcutsOpen(true),
        'shift+/': () => setShortcutsOpen(true),
        g: () => navigate('/dashboard'),
        t: () => navigate('/tasks'),
        c: () => navigate('/calendar'),
        a: () => navigate('/analytics'),
        escape: () => {
          setDrawer(false);
          setShortcutsOpen(false);
        },
      }),
      [setCommandOpen, setShortcutsOpen, openCreate, navigate, toggleFocusMode],
    ),
  );

  const meta = TITLES[pathname] ?? { title: 'Task Scheduler', subtitle: 'Plan Today. Achieve Tomorrow.' };

  return (
    <div className="flex min-h-screen w-full items-start gap-4 p-3 sm:gap-5 sm:p-4">
      {/* Desktop sidebar — sticks to the viewport instead of scrolling away. */}
      {!focusMode && (
        <div className="sticky top-4 hidden shrink-0 self-start lg:block">
          <Sidebar onCreate={() => openCreate()} />
        </div>
      )}

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-[#03040a]/75"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawer(false)}
            />
            <motion.div
              className="relative h-full w-fit"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 36 }}
            >
              <Sidebar
                mobile
                onCreate={() => {
                  setDrawer(false);
                  openCreate();
                }}
                onNavigate={() => setDrawer(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Content column — one max-width rail keeps every page aligned. */}
      <main className="min-w-0 flex-1">
        <div className={cn('mx-auto w-full', focusMode ? 'max-w-[900px]' : 'max-w-[1600px]')}>
          <Topbar
            title={meta.title}
            subtitle={meta.subtitle}
            tasks={tasks}
            onMenu={() => setDrawer(true)}
            sync={sync}
          />
          <LocalDataNotice visible={sync.state === 'local'} />

          {/* Page transition: opacity + a 6px lift only.
              The old version animated `filter: blur()` across the whole page,
              which forces a full-viewport re-rasterise on every navigation. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="pb-8"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <CommandPalette tasks={tasks} />
      <ShortcutsOverlay />
    </div>
  );
}

export default function AppLayout() {
  return (
    <TaskModalProvider>
      <Shell />
    </TaskModalProvider>
  );
}
