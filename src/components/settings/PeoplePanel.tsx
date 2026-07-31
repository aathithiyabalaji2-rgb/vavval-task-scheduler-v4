import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban, Check, Copy, Crown, Link2, Plus, ShieldCheck, Ticket, Trash2, UserRound, X,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  ConfirmDialog, GlassButton, GlassCard, GlassInput, GlassSelect, Tooltip,
} from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/services/api';
import type { Invite, ManagedUser } from '@/types';
import { fmtDate } from '@/utils/date';
import { cn } from '@/utils/cn';

const inviteUrl = (code: string) => `${window.location.origin}/register?invite=${encodeURIComponent(code)}`;

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    // Clipboard access is blocked in some mobile browsers without a gesture.
    toast.error('Could not copy — select and copy it manually');
  }
}

function inviteStatus(i: Invite): { label: string; color: string } {
  if (i.revoked) return { label: 'Revoked', color: '#94A3B8' };
  if (i.uses >= i.max_uses) return { label: 'Used up', color: '#94A3B8' };
  if (i.expires_at && new Date(i.expires_at) < new Date()) return { label: 'Expired', color: '#F59E0B' };
  return { label: 'Active', color: '#22C55E' };
}

/**
 * Owner-only workspace administration.
 *
 * Deliberately shows counts and sign-in times, never task contents — every
 * task query in the API is predicated on user_id, and this panel does not
 * create an exception to that.
 */
export default function PeoplePanel() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState('');
  const [days, setDays] = useState('14');
  const [confirm, setConfirm] = useState<ManagedUser | null>(null);

  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: adminApi.users, staleTime: 30_000 });
  const invites = useQuery({ queryKey: ['admin', 'invites'], queryFn: adminApi.invites, staleTime: 30_000 });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin'] });
  };

  const createInvite = useMutation({
    mutationFn: () =>
      adminApi.createInvite({ label: label.trim() || undefined, expires_in_days: Number(days) }),
    onSuccess: (invite) => {
      refresh();
      setLabel('');
      setCreating(false);
      void copy(inviteUrl(invite.code), 'Invite link');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const revoke = useMutation({
    mutationFn: (id: string) => adminApi.revokeInvite(id),
    onSuccess: () => { refresh(); toast.success('Invite revoked'); },
    onError: (e: Error) => toast.error(e.message),
  });

  const suspend = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => adminApi.setSuspended(id, value),
    onSuccess: (_r, v) => {
      refresh();
      toast.success(v.value ? 'Account suspended — they are signed out within seconds' : 'Account restored');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminApi.removeUser(id),
    onSuccess: (r) => { refresh(); toast.success(`${r.full_name}'s account and tasks were deleted`); },
    onError: (e: Error) => toast.error(e.message),
  });

  const list = users.data ?? [];
  const codes = invites.data ?? [];

  return (
    <GlassCard hover={false} className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.06] text-primary-400">
          <ShieldCheck size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[15px] font-semibold">People</h3>
          <p className="text-[12px] text-[rgb(var(--text-muted))]">
            Everyone with an account here. Each person&apos;s tasks are entirely their own.
          </p>
        </div>
        <GlassButton size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => setCreating((v) => !v)}>
          Invite
        </GlassButton>
      </div>

      {/* ── New invite ─────────────────────────────────────────────── */}
      {creating && (
        <div className="space-y-3 rounded-[16px] border border-white/12 bg-white/[0.04] p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_170px]">
            <GlassInput
              label="Who is it for? (optional)"
              placeholder="e.g. Divya — study group"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <GlassSelect
              label="Expires"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              options={[
                { value: '1', label: 'In 1 day' },
                { value: '7', label: 'In 7 days' },
                { value: '14', label: 'In 14 days' },
                { value: '30', label: 'In 30 days' },
                { value: '0', label: 'Never' },
              ]}
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <GlassButton size="sm" variant="ghost" onClick={() => setCreating(false)}>Cancel</GlassButton>
            <GlassButton
              size="sm"
              variant="primary"
              icon={<Ticket size={14} />}
              loading={createInvite.isPending}
              onClick={() => createInvite.mutate()}
            >
              Create code
            </GlassButton>
          </div>
          <p className="text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">
            One code, one account. The invite link is copied to your clipboard as soon as it is made —
            send it however you like and they can register with it.
          </p>
        </div>
      )}

      {/* ── Accounts ───────────────────────────────────────────────── */}
      <div className="space-y-2">
        {users.isLoading && <p className="text-[12.5px] text-[rgb(var(--text-muted))]">Loading accounts…</p>}
        {users.isError && (
          <p className="text-[12.5px] text-danger">Could not load accounts. {(users.error as Error).message}</p>
        )}

        {list.map((u) => (
          <div
            key={u.user_id}
            className={cn(
              'flex flex-wrap items-center gap-3 rounded-[15px] border border-white/10 bg-white/[0.04] px-3.5 py-3',
              u.is_suspended && 'opacity-60',
            )}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-gradient-to-br from-primary-500 to-secondary-500 text-[12px] font-bold text-white">
              {u.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
            </span>

            <div className="min-w-[160px] flex-1">
              <p className="flex items-center gap-1.5 truncate text-[13.5px] font-medium">
                {u.full_name}
                {u.is_owner && (
                  <Tooltip label="Workspace owner">
                    <Crown size={13} className="text-accent" />
                  </Tooltip>
                )}
                {u.user_id === user?.user_id && (
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-normal">you</span>
                )}
                {u.is_suspended && (
                  <span className="rounded-md bg-danger/20 px-1.5 py-0.5 text-[10px] font-medium text-danger">
                    suspended
                  </span>
                )}
              </p>
              <p className="truncate text-[11.5px] text-[rgb(var(--text-muted))]">{u.email}</p>
            </div>

            <div className="text-right text-[11.5px] leading-tight text-[rgb(var(--text-muted))]">
              <p className="tabular-nums">{u.task_count} task{u.task_count === 1 ? '' : 's'}</p>
              <p>{u.last_login_at ? `Seen ${fmtDate(u.last_login_at, 'dd MMM')}` : 'Never signed in'}</p>
            </div>

            {!u.is_owner && (
              <div className="flex shrink-0 items-center gap-1">
                <Tooltip label={u.is_suspended ? 'Restore access' : 'Suspend — blocks sign-in, keeps their data'}>
                  <button
                    onClick={() => suspend.mutate({ id: u.user_id, value: !u.is_suspended })}
                    className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10 hover:text-accent"
                    aria-label={u.is_suspended ? 'Restore account' : 'Suspend account'}
                  >
                    {u.is_suspended ? <Check size={15} /> : <Ban size={15} />}
                  </button>
                </Tooltip>
                <Tooltip label="Delete account and all of its tasks">
                  <button
                    onClick={() => setConfirm(u)}
                    className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-danger/15 hover:text-danger"
                    aria-label="Delete account"
                  >
                    <Trash2 size={15} />
                  </button>
                </Tooltip>
              </div>
            )}
          </div>
        ))}

        {!users.isLoading && list.length <= 1 && (
          <p className="rounded-[15px] border border-dashed border-white/12 px-4 py-5 text-center text-[12.5px] text-[rgb(var(--text-muted))]">
            You are the only account. Create an invite to add someone — they get their own separate
            tasks, calendar and analytics.
          </p>
        )}
      </div>

      {/* ── Invite codes ───────────────────────────────────────────── */}
      {codes.length > 0 && (
        <div className="space-y-2">
          <h4 className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[rgb(var(--text-muted))]">
            <Ticket size={12} /> Invite codes
          </h4>
          {codes.map((i) => {
            const s = inviteStatus(i);
            const usable = s.label === 'Active';
            return (
              <div
                key={i.invite_id}
                className="flex flex-wrap items-center gap-3 rounded-[15px] border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
              >
                <code className="rounded-lg border border-white/12 bg-white/[0.06] px-2 py-1 font-mono text-[12px] tracking-wider">
                  {i.code}
                </code>
                <div className="min-w-[120px] flex-1 text-[11.5px] text-[rgb(var(--text-muted))]">
                  {i.label && <p className="truncate text-[rgb(var(--text))]">{i.label}</p>}
                  <p>
                    {i.uses}/{i.max_uses} used
                    {i.expires_at ? ` · expires ${fmtDate(i.expires_at, 'dd MMM')}` : ' · no expiry'}
                    {i.redeemed_by ? ` · ${i.redeemed_by}` : ''}
                  </p>
                </div>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10.5px] font-medium"
                  style={{ borderColor: `${s.color}55`, background: `${s.color}1f`, color: s.color }}
                >
                  {s.label}
                </span>
                {usable && (
                  <div className="flex items-center gap-1">
                    <Tooltip label="Copy invite link">
                      <button
                        onClick={() => copy(inviteUrl(i.code), 'Invite link')}
                        className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10"
                        aria-label="Copy invite link"
                      >
                        <Link2 size={15} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Copy code only">
                      <button
                        onClick={() => copy(i.code, 'Code')}
                        className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-white/10"
                        aria-label="Copy code"
                      >
                        <Copy size={15} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Revoke">
                      <button
                        onClick={() => revoke.mutate(i.invite_id)}
                        className="rounded-lg p-1.5 text-[rgb(var(--text-muted))] transition hover:bg-danger/15 hover:text-danger"
                        aria-label="Revoke invite"
                      >
                        <X size={15} />
                      </button>
                    </Tooltip>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">
        <UserRound size={14} className="mt-0.5 shrink-0 text-secondary-400" />
        Accounts are fully isolated — every task query in the API is filtered by user, so no one here
        can see anyone else&apos;s tasks, including you. Suspending keeps someone&apos;s data but ends
        their session within seconds; deleting removes their tasks permanently.
      </p>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={`Delete ${confirm?.full_name}'s account?`}
        message={
          <>
            This permanently removes the account and all{' '}
            <strong className="text-[rgb(var(--text))]">{confirm?.task_count ?? 0}</strong> of its tasks,
            along with their history. This cannot be undone. To block access without losing their data,
            suspend the account instead.
          </>
        }
        confirmLabel="Delete permanently"
        loading={remove.isPending}
        onConfirm={async () => {
          if (confirm) await remove.mutateAsync(confirm.user_id);
          setConfirm(null);
        }}
      />
    </GlassCard>
  );
}
