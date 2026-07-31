import { AlertTriangle } from 'lucide-react';

/**
 * The app falls back to a local demo store when the API reports no database.
 * That fallback is useful for a first look, but it is also the single most
 * likely reason someone thinks "my tasks did not sync" or "my data vanished" —
 * each device is quietly writing to its own localStorage. So say it plainly.
 */
export default function LocalDataNotice({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-[16px] border border-accent/40 bg-accent/10 px-4 py-3"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-accent" />
      <div className="min-w-0 text-[12.5px] leading-relaxed">
        <p className="font-semibold text-[rgb(var(--text))]">
          Local demo data — this device only
        </p>
        <p className="text-[rgb(var(--text-muted))]">
          No database is configured, so tasks are saved in this browser and will not appear on your
          other devices. Add <code className="rounded bg-white/10 px-1">DATABASE_URL</code> and{' '}
          <code className="rounded bg-white/10 px-1">JWT_SECRET</code> in your Vercel project
          settings, redeploy, then sign in again to switch to real sync.
        </p>
      </div>
    </div>
  );
}
