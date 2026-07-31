import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, Mail, Zap } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { GlassButton, GlassInput, Switch } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import AuthShell from './AuthShell';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;

export default function Login() {
  const { login, mode } = useAuth();
  const navigate = useNavigate();
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await login(values.email, values.password, remember);
      toast.success('Welcome back');
      navigate('/dashboard', { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  });

  const demoSignIn = async () => {
    setValue('email', 'demo@vavval.so');
    setValue('password', 'demo1234');
    setBusy(true);
    try {
      await login('demo@vavval.so', 'demo1234', true);
      navigate('/dashboard', { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Pick up exactly where you left off."
      footer={
        <>
          New to VAVVAL S.O?{' '}
          <Link to="/register" className="font-medium text-primary-400 hover:text-primary-300">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <GlassInput
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@college.edu"
          icon={<Mail size={15} />}
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="relative">
          <GlassInput
            label="Password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            icon={<KeyRound size={15} />}
            error={errors.password?.message}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-3 top-[34px] text-[rgb(var(--text-muted))] transition hover:text-[rgb(var(--text))]"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <Switch checked={remember} onChange={setRemember} label="Remember me" description="Stay signed in for 30 days" />

        <GlassButton type="submit" variant="primary" full size="lg" loading={busy}>
          Sign in
        </GlassButton>

        {mode === 'demo' && (
          <div className="rounded-[15px] border border-accent/25 bg-accent/10 p-3.5">
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-accent">
              <Zap size={14} /> Demo mode active
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[rgb(var(--text-muted))]">
              No database is connected yet, so the module runs on seeded local data. Any credentials will work.
            </p>
            <GlassButton type="button" variant="outline" size="sm" className="mt-3" onClick={demoSignIn} loading={busy}>
              Enter demo workspace
            </GlassButton>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
