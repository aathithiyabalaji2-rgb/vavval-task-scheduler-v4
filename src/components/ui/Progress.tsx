import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

export function ProgressBar({
  value, color = '#8B5CF6', className, height = 8, showLabel = false,
}: { value: number; color?: string; className?: string; height?: number; showLabel?: boolean }) {
  const pct = Math.min(Math.max(value, 0), 100);
  return (
    <div className={cn('w-full', className)}>
      <div
        className="relative w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.07]"
        style={{ height }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}, ${color}bb)`, boxShadow: `0 0 16px -2px ${color}` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      {showLabel && <p className="mt-1 text-right text-[11px] text-[rgb(var(--text-muted))]">{pct}%</p>}
    </div>
  );
}

export function ProgressRing({
  value, size = 96, stroke = 8, color = '#8B5CF6', track = 'rgba(255,255,255,0.10)', label, sub,
}: {
  value: number; size?: number; stroke?: number; color?: string; track?: string;
  label?: string; sub?: string;
}) {
  const pct = Math.min(Math.max(value, 0), 100);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const id = `ring-${color.replace('#', '')}`;

  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (pct / 100) * c }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${color}aa)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-xl font-bold leading-none">{label ?? `${pct}%`}</span>
        {sub && <span className="mt-1 text-[10.5px] uppercase tracking-wider text-[rgb(var(--text-muted))]">{sub}</span>}
      </div>
    </div>
  );
}

export function AnimatedCounter({
  value, duration = 1.1, className, suffix = '',
}: { value: number; duration?: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const from = display;
    const tick = (now: number) => {
      const t = Math.min((now - start) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView]);

  return (
    <span ref={ref} className={className}>
      {display}
      {suffix}
    </span>
  );
}
