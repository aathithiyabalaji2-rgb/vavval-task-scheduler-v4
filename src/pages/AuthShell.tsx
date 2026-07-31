import { motion } from 'framer-motion';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { APP_NAME, MODULE_NAME, TAGLINE } from '@/constants';

const HIGHLIGHTS = [
  'Smart reminders, countdowns and overdue alerts',
  'Calendar with day, week, month and agenda views',
  'Analytics for study hours, streaks and completion',
  'Pomodoro timer built into every task',
];

export default function AuthShell({
  title, subtitle, children, footer,
}: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong glass-sheen grid w-full max-w-5xl overflow-hidden p-0 lg:grid-cols-[1.05fr_1fr]"
      >
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
          <div
            className="pointer-events-none absolute -left-16 -top-20 h-72 w-72 rounded-full"
            style={{ background: 'radial-gradient(circle, rgb(var(--primary) / .55), transparent 68%)', filter: 'blur(50px)' }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -right-10 h-72 w-72 rounded-full"
            style={{ background: 'radial-gradient(circle, rgb(var(--secondary) / .45), transparent 68%)', filter: 'blur(56px)' }}
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span
                className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-gradient-to-br from-primary-500/80 to-secondary-500/60"
                style={{ boxShadow: '0 0 36px -8px rgb(var(--primary) / 1)', animation: 'floatY 5s ease-in-out infinite' }}
              >
                <Sparkles size={22} className="text-white" />
              </span>
              <div>
                <p className="font-display text-lg font-bold leading-tight">{APP_NAME}</p>
                <p className="text-[12px] text-[rgb(var(--text-muted))]">Student Operating System</p>
              </div>
            </div>

            <h2 className="mt-12 font-display text-4xl font-extrabold leading-[1.1] tracking-tight">
              <span className="text-gradient">{MODULE_NAME}</span>
            </h2>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[rgb(var(--text-muted))]">
              {TAGLINE} A calm, focused workspace for everything you have to study, submit and ship.
            </p>

            <ul className="mt-9 space-y-3.5">
              {HIGHLIGHTS.map((h, i) => (
                <motion.li
                  key={h}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.09 }}
                  className="flex items-start gap-3 text-[13.5px] text-[rgb(var(--text-muted))]"
                >
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-primary-400" />
                  {h}
                </motion.li>
              ))}
            </ul>
          </div>

          <p className="relative text-[11.5px] text-[rgb(var(--text-muted))]/70">
            © {new Date().getFullYear()} VAVVAL S.O — Task Scheduler Module
          </p>
        </div>

        {/* Form panel */}
        <div className="border-white/10 p-7 sm:p-10 lg:border-l">
          <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-[13.5px] text-[rgb(var(--text-muted))]">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-7 text-center text-[13px] text-[rgb(var(--text-muted))]">{footer}</div>
        </div>
      </motion.div>
    </div>
  );
}
