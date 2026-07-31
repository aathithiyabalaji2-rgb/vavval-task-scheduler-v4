import {
  BarChart3, CalendarDays, ChevronLeft, History, LayoutDashboard, ListChecks,
  Plus, Search, Settings, Sparkles,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { APP_NAME, MODULE_NAME, TAGLINE } from '@/constants';
import { useUI } from '@/contexts/UIContext';
import { cn } from '@/utils/cn';
import { GlassButton, Tooltip } from '@/components/ui';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ onCreate, mobile, onNavigate }: {
  onCreate: () => void; mobile?: boolean; onNavigate?: () => void;
}) {
  const { sidebarCollapsed, toggleSidebar, setCommandOpen } = useUI();
  const collapsed = mobile ? false : sidebarCollapsed;
  const navigate = useNavigate();

  return (
    /* Width animates with a plain CSS transition. framer-motion's `layout`
       prop measured this element on every commit and re-laid out the whole
       page with it — expensive, and it fought the sticky positioning. */
    <aside
      className={cn(
        'glass glass-chrome glass-sheen relative z-30 flex shrink-0 flex-col gap-5 p-4',
        'transition-[width] duration-300 ease-out',
        mobile
          ? 'h-full w-[86vw] max-w-[320px] rounded-none rounded-r-[24px]'
          : 'h-[calc(100vh-2rem)]',
        collapsed ? 'w-[84px]' : 'w-[254px]',
      )}
    >
      {/* Brand */}
      <div className={cn('flex items-center gap-3 px-1 pt-1', collapsed && 'justify-center')}>
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/20 bg-gradient-to-br from-primary-500/80 to-secondary-500/60"
          style={{ boxShadow: '0 0 26px -10px rgb(var(--primary) / 0.9)' }}
        >
          <Sparkles size={20} className="text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-bold leading-tight tracking-tight">{APP_NAME}</p>
            <p className="truncate text-[11px] text-[rgb(var(--text-muted))]">{MODULE_NAME}</p>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className={cn('flex flex-col gap-2', collapsed && 'items-center')}>
        <GlassButton
          variant="primary"
          full={!collapsed}
          size={collapsed ? 'icon' : 'md'}
          onClick={onCreate}
          icon={<Plus size={17} />}
        >
          {!collapsed && 'New task'}
        </GlassButton>
        <GlassButton
          variant="outline"
          full={!collapsed}
          size={collapsed ? 'icon' : 'md'}
          onClick={() => setCommandOpen(true)}
          icon={<Search size={16} />}
        >
          {!collapsed && (
            <span className="flex w-full items-center justify-between gap-2">
              Search
              <kbd className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px]">⌘K</kbd>
            </span>
          )}
        </GlassButton>
      </div>

      {/* Navigation */}
      <nav className="no-scrollbar -mx-1 flex-1 space-y-1 overflow-y-auto px-1">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Tooltip key={to} label={collapsed ? label : ''}>
            <NavLink
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group relative flex w-full items-center gap-3 rounded-[14px] border px-3 py-2.5 text-sm font-medium transition-colors duration-200',
                  collapsed && 'justify-center px-0',
                  isActive
                    ? 'border-white/20 bg-gradient-to-r from-primary-500/30 to-secondary-500/10 text-white'
                    : 'border-transparent text-[rgb(var(--text-muted))] hover:bg-white/[0.06] hover:text-[rgb(var(--text))]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={cn('shrink-0', isActive && 'text-primary-400')} />
                  {!collapsed && <span className="truncate">{label}</span>}
                  {isActive && !collapsed && (
                    <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-primary-400" />
                  )}
                </>
              )}
            </NavLink>
          </Tooltip>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-2.5">
        {!collapsed && (
          <button
            className="w-full rounded-[16px] border border-white/10 bg-white/[0.04] p-3.5 text-left transition hover:border-white/20"
            onClick={() => navigate('/analytics')}
          >
            <p className="font-display text-[12.5px] font-semibold text-gradient">{TAGLINE}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[rgb(var(--text-muted))]">
              Track your streak and study hours in Analytics.
            </p>
          </button>
        )}
        {!mobile && (
          <button
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-white/10 bg-white/[0.04] py-2 text-[12px] text-[rgb(var(--text-muted))] transition hover:bg-white/[0.1] hover:text-[rgb(var(--text))]"
          >
            <ChevronLeft size={15} className={cn('transition-transform duration-300', collapsed && 'rotate-180')} />
            {!collapsed && 'Collapse'}
          </button>
        )}
      </div>
    </aside>
  );
}
