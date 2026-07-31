import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function Switch({
  checked, onChange, label, description,
}: { checked: boolean; onChange: (v: boolean) => void; label?: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      {(label || description) && (
        <span className="min-w-0">
          {label && <span className="block text-sm font-medium">{label}</span>}
          {description && <span className="block text-xs text-[rgb(var(--text-muted))]">{description}</span>}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative w-12 shrink-0 rounded-full border transition-all duration-300',
          checked
            ? 'border-primary/60 bg-gradient-to-r from-primary-500 to-secondary-400 shadow-[0_0_22px_-6px_rgb(var(--primary) / .95)]'
            : 'border-white/15 bg-white/[0.08]',
        )}
        style={{ height: 26 }}
      >
        <motion.span
          className="absolute top-1/2 block h-[19px] w-[19px] -translate-y-1/2 rounded-full bg-white shadow-md"
          animate={{ left: checked ? 26 : 3 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </button>
    </label>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export function Segmented<T extends string>({
  value, onChange, options, className, size = 'md',
}: { value: T; onChange: (v: T) => void; options: SegmentOption<T>[]; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-[15px] border border-white/12 bg-white/[0.05] p-1',
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 rounded-[11px] font-medium transition-colors duration-300',
              size === 'sm' ? 'px-2.5 py-1.5 text-[12px]' : 'px-3.5 py-2 text-[13px]',
              active ? 'text-white' : 'text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text))]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${options.map((x) => x.value).join('')}`}
                className="absolute inset-0 rounded-[11px] border border-white/20 bg-gradient-to-br from-primary-500/70 to-secondary-500/50"
                style={{ boxShadow: '0 0 24px -8px rgb(var(--primary) / .95)' }}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Chip({
  active, onClick, children, color, className,
}: { active?: boolean; onClick?: () => void; children: ReactNode; color?: string; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 active:scale-95',
        active
          ? 'border-white/25 text-white'
          : 'border-white/12 bg-white/[0.05] text-[rgb(var(--text-muted))] hover:border-white/25 hover:text-[rgb(var(--text))]',
        className,
      )}
      style={
        active
          ? {
              background: color ? `${color}2e` : 'rgb(var(--primary) / 0.24)',
              boxShadow: `0 0 22px -8px ${color ?? '#8B5CF6'}`,
              color: color ?? '#C4B5FD',
              borderColor: `${color ?? '#8B5CF6'}66`,
            }
          : undefined
      }
    >
      {children}
    </button>
  );
}

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/15 bg-[#0b1226]/95 px-2.5 py-1 text-[11.5px] text-white opacity-0 shadow-xl transition-opacity duration-200 group-hover/tt:opacity-100">
        {label}
      </span>
    </span>
  );
}
