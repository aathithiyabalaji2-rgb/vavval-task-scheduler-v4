import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { GlassCard } from './GlassCard';

export const Skeleton = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <div className={cn('skeleton', className)} style={style} />
);

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <GlassCard hover={false} className="space-y-3">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-3.5 w-full" style={{ width: `${90 - i * 12}%` }} />
      ))}
    </GlassCard>
  );
}

export function EmptyState({
  icon, title, message, action, className,
}: { icon?: ReactNode; title: string; message?: string; action?: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}
    >
      {icon && (
        <div
          className="mb-5 grid h-20 w-20 place-items-center rounded-[26px] border border-white/12 bg-white/[0.05] text-primary-400"
          style={{ animation: 'floatY 6s ease-in-out infinite', boxShadow: '0 0 46px -14px rgb(var(--primary) / .8)' }}
        >
          {icon}
        </div>
      )}
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-[rgb(var(--text-muted))]">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      title="We couldn't load this"
      message={message ?? 'Check your connection and try again.'}
      action={
        onRetry && (
          <button
            onClick={onRetry}
            className="rounded-[15px] border border-white/20 bg-white/[0.07] px-5 py-2.5 text-sm transition hover:bg-white/[0.13]"
          >
            Retry
          </button>
        )
      }
    />
  );
}
