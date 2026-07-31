import { Cloud, CloudOff, HardDrive, Pause, RefreshCw } from 'lucide-react';
import type { SyncState } from '@/hooks/useLiveSync';
import { Tooltip } from '@/components/ui';
import { cn } from '@/utils/cn';

const MAP: Record<SyncState, { icon: typeof Cloud; label: string; tip: string; color: string }> = {
  live:     { icon: Cloud,     label: 'Synced',  tip: 'Changes appear on your other devices within a few seconds', color: '#22C55E' },
  checking: { icon: RefreshCw, label: 'Syncing', tip: 'Checking for changes from your other devices',              color: '#60A5FA' },
  paused:   { icon: Pause,     label: 'Paused',  tip: 'Sync is holding off while you have an editor open',         color: '#F59E0B' },
  offline:  { icon: CloudOff,  label: 'Offline', tip: 'No connection — changes will sync when you are back online', color: '#EF4444' },
  local:    { icon: HardDrive, label: 'Local',   tip: 'Demo data on this device only. Set DATABASE_URL to sync.',   color: '#F9A826' },
};

/** Small always-visible truth about whether this device is actually in sync. */
export default function SyncBadge({ state, lastSync, onClick }: {
  state: SyncState; lastSync: Date | null; onClick?: () => void;
}) {
  const m = MAP[state];
  const Icon = m.icon;
  const when = lastSync
    ? lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <Tooltip label={when ? `${m.tip} · last change ${when}` : m.tip}>
      <button
        onClick={onClick}
        aria-label={`Sync status: ${m.label}`}
        className="flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11.5px] font-medium transition"
        style={{ borderColor: `${m.color}44`, background: `${m.color}14`, color: m.color }}
      >
        <Icon size={12} className={cn(state === 'checking' && 'animate-spin')} />
        <span className="hidden lg:inline">{m.label}</span>
      </button>
    </Tooltip>
  );
}
