import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, KeyRound, Lock, Mail, Ticket, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { GlassButton, GlassInput, ProgressBar } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { checkRegistration } from '@/services/api';
import AuthShell from './AuthShell';

const schema = z
  .object({
    full_name: z.string().trim().min(2, 'Tell us your name'),
    email: z.string().trim().email('Enter a valid email address'),
    institution: z.string().trim().optional(),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
    invite_code: z.string().trim().optional(),
  })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

type Values = z.infer<typeof schema>;

const strength = (pw: string) => {
  let score = 0;
  if (pw.length >= 8) score += 30;
  if (pw.length >= 12) score += 15;
  if (/[A-Z]/.test(pw)) score += 18;
  if (/[0-9]/.test(pw)) score += 18;
  if (/[^A-Za-z0-9]/.test(pw)) score += 19;
  return Math.min(score, 100);
};

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [reg, setReg] = useState<{ open: boolean; invites: boolean } | null>(null);

  // The first account opens the workspace; after that it is invite-only.
  useEffect(() => {
    let alive = true;
    checkRegistration()
      .then((v) => alive && setReg(v))
      .catch(() => alive && setReg({ open: true, invites: false }));
    return () => {
      alive = false;
    };
  }, []);

  const needsInvite = reg?.open === false && reg.invites;
  const closed = reg?.open === false && !reg.invites;

  // An invite link carries the code in the query string: /register?invite=ABCD-…
  const [params] = useSearchParams();
  const invited = params.get('invite') ?? '';

  const { register, handleSubmit, watch, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '', email: '', institution: '', password: '', confirm: '', invite_code: invited,
    },
  });

  const pw = watch('password') ?? '';
  const score = strength(pw);
  const tone = score < 40 ? '#EF4444' : score < 70 ? '#F59E0B' : '#22C55E';
  const label = score < 40 ? 'Weak' : score < 70 ? 'Good' : 'Strong';

  const submit = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await signUp({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        institution: values.institution || undefined,
        invite_code: values.invite_code?.trim() || undefined,
      });
      toast.success('Account created — welcome aboard');
      navigate('/dashboard', { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your student workspace in under a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary-400 hover:text-primary-300">
            Sign in
          </Link>
        </>
      }
    >
      {needsInvite && (
        <div className="mb-5 flex items-start gap-3 rounded-[16px] border border-secondary/40 bg-secondary/10 px-4 py-3.5">
          <Ticket size={16} className="mt-0.5 shrink-0 text-secondary-400" />
          <p className="text-[12.5px] leading-relaxed">
            <span className="block font-semibold">This workspace is invite-only</span>
            <span className="text-[rgb(var(--text-muted))]">
              Enter the code the owner gave you below. Your tasks will be completely separate from
              everyone else&apos;s — nobody can see them but you.
            </span>
          </p>
        </div>
      )}

      {closed && (
        <div className="mb-5 flex items-start gap-3 rounded-[16px] border border-accent/40 bg-accent/10 px-4 py-3.5">
          <Lock size={16} className="mt-0.5 shrink-0 text-accent" />
          <p className="text-[12.5px] leading-relaxed">
            <span className="block font-semibold">Sign-ups are closed</span>
            <span className="text-[rgb(var(--text-muted))]">
              This deployment is not accepting new accounts.{' '}
              <Link to="/login" className="font-medium text-primary-400 hover:text-primary-300">
                Sign in
              </Link>{' '}
              with an existing one — the same email and password work on every device.
            </span>
          </p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <GlassInput label="Full name" placeholder="Athiyan E." icon={<User size={15} />}
          error={errors.full_name?.message} {...register('full_name')} />
        <GlassInput label="Email address" type="email" autoComplete="email" placeholder="you@college.edu"
          icon={<Mail size={15} />} error={errors.email?.message} {...register('email')} />
        <GlassInput label="Institution (optional)" placeholder="VAVVAL Institute of Technology"
          icon={<Building2 size={15} />} {...register('institution')} />

        {needsInvite && (
          <GlassInput
            label="Invite code"
            placeholder="ABCD-EFGH-JKLM"
            icon={<Ticket size={15} />}
            autoCapitalize="characters"
            error={errors.invite_code?.message}
            {...register('invite_code')}
          />
        )}

        <div className="space-y-2">
          <GlassInput label="Password" type="password" autoComplete="new-password" placeholder="At least 8 characters"
            icon={<KeyRound size={15} />} error={errors.password?.message} {...register('password')} />
          {pw && (
            <div className="flex items-center gap-3">
              <ProgressBar value={score} color={tone} height={5} className="flex-1" />
              <span className="text-[11.5px] font-medium" style={{ color: tone }}>{label}</span>
            </div>
          )}
        </div>

        <GlassInput label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat your password"
          icon={<KeyRound size={15} />} error={errors.confirm?.message} {...register('confirm')} />

        <GlassButton type="submit" variant="primary" full size="lg" loading={busy} disabled={closed}>
          Create account
        </GlassButton>

        <p className="text-center text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">
          Passwords are hashed with bcrypt and never stored in plain text.
        </p>
      </form>
    </AuthShell>
  );
}
