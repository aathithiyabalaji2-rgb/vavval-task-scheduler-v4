import {
  Bell, Check, Database, Gauge, Info, Keyboard, LogOut, Palette, PartyPopper, RotateCcw, Shield, Zap,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog, GlassButton, GlassCard, Segmented, Switch } from '@/components/ui';
import PeoplePanel from '@/components/settings/PeoplePanel';
import { APP_NAME, MODULE_NAME, TAGLINE } from '@/constants';
import { FX_TIERS, THEMES } from '@/constants/themes';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { useUI } from '@/contexts/UIContext';
import { demoStore } from '@/services/api';
import { useTaskMutations } from '@/hooks/useTasks';

function Section({ title, description, icon: Icon, children }: {
  title: string; description?: string; icon: typeof Bell; children: React.ReactNode;
}) {
  return (
    <GlassCard hover={false}>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.06] text-primary-400">
          <Icon size={18} />
        </span>
        <div>
          <h3 className="font-display text-[15px] font-semibold">{title}</h3>
          {description && <p className="text-[12px] text-[rgb(var(--text-muted))]">{description}</p>}
        </div>
      </div>
      <div className="space-y-1">{children}</div>
    </GlassCard>
  );
}

export default function SettingsPage() {
  const ui = useUI();
  const { user, logout, mode, isOwner } = useAuth();
  const { invalidate } = useTaskMutations();
  const navigate = useNavigate();
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <div className="space-y-5 pb-6">
      <GlassCard hover={false} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span
            className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 font-display text-lg font-bold text-white"
            style={{ boxShadow: '0 0 34px -8px rgb(var(--primary) / 1)' }}
          >
            {(user?.full_name ?? 'S').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[16px] font-semibold">{user?.full_name}</p>
            <p className="truncate text-[12.5px] text-[rgb(var(--text-muted))]">{user?.email}</p>
            {user?.institution && <p className="truncate text-[11.5px] text-[rgb(var(--text-muted))]">{user.institution}</p>}
          </div>
        </div>
        <GlassButton variant="danger" icon={<LogOut size={15} />} onClick={async () => { await logout(); navigate('/login'); }}>
          Sign out
        </GlassButton>
      </GlassCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Appearance" description="Palette and layout density" icon={Palette}>
          <div className="grid grid-cols-2 gap-2 pb-3 sm:grid-cols-3">
            {THEMES.map((t) => {
              const active = ui.theme === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => ui.set('theme', t.value)}
                  title={t.hint}
                  className={cn(
                    'group relative overflow-hidden rounded-[15px] border p-2.5 text-left transition',
                    active ? 'border-primary/60 bg-primary/10' : 'border-white/12 bg-white/[0.04] hover:border-white/25',
                  )}
                >
                  <span
                    className="mb-2 block h-9 w-full rounded-[9px] border border-white/10"
                    style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]} 55%, ${t.swatch[2]})` }}
                  />
                  <span className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-medium">{t.label}</span>
                    {active && <Check size={13} className="text-primary-400" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between py-2">
            <span>
              <span className="block text-sm font-medium">Density</span>
              <span className="block text-xs text-[rgb(var(--text-muted))]">Spacing between cards</span>
            </span>
            <Segmented
              value={ui.density}
              onChange={(v) => ui.set('density', v)}
              size="sm"
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </div>
          <Switch
            checked={ui.sidebarCollapsed}
            onChange={(v) => ui.set('sidebarCollapsed', v)}
            label="Collapse sidebar by default"
            description="More room for your task board"
          />
        </Section>

        <Section
          title="Performance"
          description="How much visual effort this device should spend"
          icon={Gauge}
        >
          <div className="space-y-2 pb-1">
            {FX_TIERS.map((t) => {
              const active = ui.fx === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => ui.set('fx', t.value)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition',
                    active ? 'border-primary/60 bg-primary/10' : 'border-white/12 bg-white/[0.04] hover:border-white/25',
                  )}
                >
                  <span
                    className={cn(
                      'mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 transition',
                      active ? 'border-primary bg-primary' : 'border-white/30',
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium">{t.label}</span>
                    <span className="block text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">{t.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">
            <Zap size={14} className="mt-0.5 shrink-0 text-accent" />
            The tier is picked automatically on first load from your device&apos;s memory, CPU cores and
            motion preference. Drop to <strong className="font-medium text-[rgb(var(--text))]">Lite</strong> if
            scrolling ever stutters — it removes every backdrop blur, which is by far the most expensive
            thing a glass interface does.
          </p>
        </Section>

        <Section title="Notifications" description="Reminders and alerts" icon={Bell}>
          <Switch
            checked={ui.notifications}
            onChange={(v) => {
              ui.set('notifications', v);
              if (v && 'Notification' in window) Notification.requestPermission();
            }}
            label="Browser reminders"
            description="Alerts before a task starts and when it goes overdue"
          />
          <Switch checked={ui.sound} onChange={(v) => ui.set('sound', v)} label="Sound cues" description="Play a soft chime with reminders" />
          <Switch checked={ui.confetti} onChange={(v) => ui.set('confetti', v)} label="Celebrate completions" description="Confetti burst when a task is finished" />
          <p className="mt-2 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-[11.5px] text-[rgb(var(--text-muted))]">
            <PartyPopper size={14} className="mt-0.5 shrink-0 text-accent" />
            Notification permission is granted by your browser — you can revoke it any time from the site settings.
          </p>
        </Section>

        <Section title="Data & storage" description="Where your tasks live" icon={Database}>
          <div className="space-y-2.5 text-[13px]">
            <p className="flex items-center justify-between">
              <span className="text-[rgb(var(--text-muted))]">Mode</span>
              <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: mode === 'live' ? '#22C55E' : '#F9A826' }}>
                <Zap size={13} /> {mode === 'live' ? 'Cloud database' : 'Local demo data'}
              </span>
            </p>
            <p className="flex items-center justify-between">
              <span className="text-[rgb(var(--text-muted))]">Backend</span>
              <span className="font-medium">Vercel Serverless + Postgres</span>
            </p>
            <p className="flex items-center justify-between">
              <span className="text-[rgb(var(--text-muted))]">Local storage used for</span>
              <span className="font-medium">UI preferences only</span>
            </p>
            <p className="flex items-center justify-between">
              <span className="text-[rgb(var(--text-muted))]">Device sync</span>
              <span className="font-medium">
                {mode === 'live' ? 'On — every device, ~6s' : 'Off — this browser only'}
              </span>
            </p>
          </div>
          {mode === 'demo' ? (
            <>
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-accent/35 bg-accent/10 p-3 text-[11.5px] leading-relaxed">
                <Zap size={14} className="mt-0.5 shrink-0 text-accent" />
                <span>
                  No database is configured, so tasks live in this browser and will not reach your
                  other devices. Add <code className="rounded bg-white/10 px-1">DATABASE_URL</code> and{' '}
                  <code className="rounded bg-white/10 px-1">JWT_SECRET</code> in Vercel, redeploy, then
                  sign in again.
                </span>
              </p>
              <GlassButton size="sm" variant="outline" icon={<RotateCcw size={14} />} className="mt-3" onClick={() => setResetOpen(true)}>
                Reset demo data
              </GlassButton>
            </>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-[11.5px] leading-relaxed">
              <Zap size={14} className="mt-0.5 shrink-0 text-success" />
              <span>
                Signed in on this device. Use the same email and password anywhere else and both
                devices read and write the same data — edits show up within a few seconds.
              </span>
            </p>
          )}
        </Section>

        <Section title="Security" description="How your account is protected" icon={Shield}>
          <ul className="space-y-2.5 text-[13px] text-[rgb(var(--text-muted))]">
            <li className="flex gap-2"><Shield size={14} className="mt-0.5 shrink-0 text-success" /> Passwords hashed with bcrypt (10 rounds)</li>
            <li className="flex gap-2"><Shield size={14} className="mt-0.5 shrink-0 text-success" /> JWT sessions with HttpOnly, Secure, SameSite cookies</li>
            <li className="flex gap-2"><Shield size={14} className="mt-0.5 shrink-0 text-success" /> Parameterised SQL — no string-built queries</li>
            <li className="flex gap-2"><Shield size={14} className="mt-0.5 shrink-0 text-success" /> Zod validation on every API payload</li>
            <li className="flex gap-2"><Shield size={14} className="mt-0.5 shrink-0 text-success" /> Rate limiting on auth and write endpoints</li>
          </ul>
        </Section>
      </div>

      {/* Only the workspace owner can see or manage other accounts. */}
      {isOwner && mode === 'live' && <PeoplePanel />}

      <Section title="Keyboard shortcuts" description="Move faster without the mouse" icon={Keyboard}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['⌘ / Ctrl + K', 'Open command palette'],
            ['N', 'Create a new task'],
            ['F', 'Toggle focus mode'],
            ['?', 'Show the shortcut sheet'],
            ['Esc', 'Close dialogs'],
            ['G / T / C / A', 'Dashboard, Tasks, Calendar, Analytics'],
          ].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between rounded-[14px] border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <span className="text-[12.5px] text-[rgb(var(--text-muted))]">{label}</span>
              <kbd className="rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium">{key}</kbd>
            </div>
          ))}
        </div>
      </Section>

      <GlassCard hover={false} className="text-center">
        <p className="flex items-center justify-center gap-2 font-display text-[15px] font-semibold">
          <Info size={15} className="text-primary-400" /> {APP_NAME} · {MODULE_NAME}
        </p>
        <p className="mt-1 text-[12.5px] text-[rgb(var(--text-muted))]">{TAGLINE}</p>
        <p className="mt-1 text-[11.5px] text-[rgb(var(--text-muted))]/70">Version 1.0.0 · React 19 · Vite · Vercel</p>
      </GlassCard>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        message="Your local demo tasks will be replaced with the original seeded set. Cloud data is never affected."
        confirmLabel="Reset"
        onConfirm={() => {
          demoStore.reset();
          invalidate();
          setResetOpen(false);
          toast.success('Demo data restored');
        }}
      />
    </div>
  );
}
