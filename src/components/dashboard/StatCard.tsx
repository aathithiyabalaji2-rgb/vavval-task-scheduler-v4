import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { AnimatedCounter, GlassCard, ProgressBar } from '@/components/ui';

export default function StatCard({
  label, value, icon: Icon, color, hint, progress, suffix, delay = 0, onClick,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  hint?: string;
  progress?: number;
  suffix?: string;
  delay?: number;
  onClick?: () => void;
}) {
  return (
    <GlassCard
      onClick={onClick}
      initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={onClick ? 'cursor-pointer' : ''}
      glow={`${color}55`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium uppercase tracking-[0.12em] text-[rgb(var(--text-muted))]">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold leading-none tabular-nums">
            <AnimatedCounter value={value} suffix={suffix} />
          </p>
          {hint && <p className="mt-1.5 text-[11.5px] text-[rgb(var(--text-muted))]">{hint}</p>}
        </div>
        <motion.span
          whileHover={{ scale: 1.12, rotate: 6 }}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border"
          style={{
            background: `${color}1f`,
            borderColor: `${color}44`,
            color,
            boxShadow: `0 0 26px -8px ${color}`,
          }}
        >
          <Icon size={21} />
        </motion.span>
      </div>
      {progress !== undefined && <ProgressBar value={progress} color={color} height={6} className="mt-4" />}
    </GlassCard>
  );
}
