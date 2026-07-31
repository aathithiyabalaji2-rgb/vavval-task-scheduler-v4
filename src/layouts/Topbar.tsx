import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Focus, LogOut, Menu, Search, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SyncBadge from '@/components/SyncBadge';
import ThemeMenu from '@/components/ThemeMenu';
import { useAuth } from '@/contexts/AuthContext';
import { useUI } from '@/contexts/UIContext';
import type { SyncState } from '@/hooks/useLiveSync';
import type { Task } from '@/types';
import { relativeDue, todayISO } from '@/utils/date';
import { GlassButton, Badge, Tooltip } from '@/components/ui';
import { cn } from '@/utils/cn';

export default function Topbar({
  title, subtitle, tasks, onMenu, sync,
}: {
  title: string;
  subtitle?: string;
  tasks: Task[];
  onMenu: () => void;
  sync: { state: SyncState; lastSync: Date | null; checkNow: () => void };
}) {
  const { user, logout, mode } = useAuth();
  const { setCommandOpen, focusMode, toggleFocusMode } = useUI();
  const [openBell, setOpenBell] = useState(false);
  const [openUser, setOpenUser] = useState(false);
  const navigate = useNavigate();

  const alerts = useMemo(() => {
    const open = tasks.filter((t) => t.status !== 'completed' && !t.is_deleted && !t.is_archived);
    const today = todayISO();
    return [
      ...open.filter((t) => t.due_date && t.due_date < today).map((t) => ({ t, kind: 'overdue' as const })),
      ...open.filter((t) => t.due_date === today).map((t) => ({ t, kind: 'today' as const })),
    ].slice(0, 8);
  }, [tasks]);

  const initials = (user?.full_name ?? 'S')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    /* `top-4` matches the shell's p-4 gutter so the bar parks flush with the
       sidebar instead of floating a few pixels out of line. */
    <header className="glass glass-chrome glass-sheen sticky top-3 z-40 mb-4 flex h-[62px] sm:top-4 items-center gap-2 px-3 sm:gap-2.5 sm:px-4">
      <GlassButton size="icon" variant="ghost" className="lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu size={18} />
      </GlassButton>

      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-[17px] font-bold leading-tight sm:text-xl">{title}</h1>
        {subtitle && (
          <p className="hidden truncate text-[12.5px] leading-tight text-[rgb(var(--text-muted))] sm:block">
            {subtitle}
          </p>
        )}
      </div>

      {mode === 'demo' && (
        <Badge color="#F9A826" icon={<Zap size={11} />} className="hidden shrink-0 xl:inline-flex">
          Demo data
        </Badge>
      )}

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <SyncBadge state={sync.state} lastSync={sync.lastSync} onClick={sync.checkNow} />

        <GlassButton
          size="icon"
          variant="ghost"
          className="hidden sm:inline-flex"
          onClick={() => setCommandOpen(true)}
          aria-label="Search"
        >
          <Search size={17} />
        </GlassButton>

        <Tooltip label={focusMode ? 'Exit focus mode (F)' : 'Focus mode (F)'}>
          <GlassButton
            size="icon"
            variant={focusMode ? 'primary' : 'ghost'}
            onClick={toggleFocusMode}
            aria-label="Toggle focus mode"
            aria-pressed={focusMode}
          >
            <Focus size={17} />
          </GlassButton>
        </Tooltip>

        <ThemeMenu />

        {/* Notifications */}
        <div className="relative">
          <GlassButton
            size="icon"
            variant="ghost"
            onClick={() => { setOpenBell((v) => !v); setOpenUser(false); }}
            aria-label="Notifications"
          >
            <Bell size={17} />
            {alerts.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />
            )}
          </GlassButton>
          <AnimatePresence>
            {openBell && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpenBell(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="glass-strong glass-chrome absolute right-0 top-12 z-20 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden p-0"
                >
                  <div className="border-b border-white/10 px-4 py-3">
                    <p className="font-display text-sm font-semibold">Notification centre</p>
                    <p className="text-[11.5px] text-[rgb(var(--text-muted))]">
                      {alerts.length} item{alerts.length === 1 ? '' : 's'} need attention
                    </p>
                  </div>
                  <div className="no-scrollbar max-h-[320px] overflow-y-auto">
                    {alerts.length === 0 && (
                      <p className="px-4 py-8 text-center text-[13px] text-[rgb(var(--text-muted))]">
                        You&apos;re all caught up ✨
                      </p>
                    )}
                    {alerts.map(({ t, kind }) => (
                      <button
                        key={t.task_id}
                        onClick={() => { setOpenBell(false); navigate('/tasks'); }}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.06]"
                      >
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                          style={{ background: kind === 'overdue' ? '#EF4444' : '#F59E0B' }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">{t.title}</span>
                          <span className="block text-[11.5px] text-[rgb(var(--text-muted))]">
                            {kind === 'overdue' ? 'Overdue' : 'Due today'} · {relativeDue(t.due_date).label}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => { setOpenUser((v) => !v); setOpenBell(false); }}
            className={cn(
              'flex items-center gap-2.5 rounded-[14px] border border-white/12 bg-white/[0.05] p-1.5 transition',
              'hover:border-white/25 hover:bg-white/[0.1] xl:pr-3',
            )}
          >
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-primary-500 to-secondary-500 text-[12px] font-bold text-white"
            >
              {initials}
            </span>
            <span className="hidden min-w-0 text-left xl:block">
              <span className="block max-w-[120px] truncate text-[12.5px] font-medium leading-tight">
                {user?.full_name}
              </span>
              <span className="block text-[10.5px] capitalize leading-tight text-[rgb(var(--text-muted))]">
                {user?.role}
              </span>
            </span>
          </button>
          <AnimatePresence>
            {openUser && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpenUser(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="glass-strong glass-chrome absolute right-0 top-12 z-20 w-[250px] p-0"
                >
                  <div className="border-b border-white/10 px-4 py-3.5">
                    <p className="truncate text-sm font-semibold">{user?.full_name}</p>
                    <p className="truncate text-[11.5px] text-[rgb(var(--text-muted))]">{user?.email}</p>
                    {user?.institution && (
                      <p className="mt-1 truncate text-[11px] text-[rgb(var(--text-muted))]">{user.institution}</p>
                    )}
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => { setOpenUser(false); navigate('/settings'); }}
                      className="w-full rounded-[12px] px-3 py-2 text-left text-[13px] transition hover:bg-white/[0.08]"
                    >
                      Settings &amp; preferences
                    </button>
                    <button
                      onClick={async () => { await logout(); navigate('/login'); }}
                      className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-[13px] text-danger transition hover:bg-danger/10"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
