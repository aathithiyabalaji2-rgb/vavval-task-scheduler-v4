import { forwardRef, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Variant = 'primary' | 'ghost' | 'outline' | 'danger' | 'success' | 'subtle';
type Size = 'sm' | 'md' | 'lg' | 'icon';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  loading?: boolean;
  full?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'text-white border-white/20 bg-gradient-to-br from-primary-500/90 to-secondary-500/80 hover:shadow-[0_0_38px_-8px_rgb(var(--primary) / 0.85)]',
  ghost: 'text-[rgb(var(--text))] border-transparent bg-white/[0.06] hover:bg-white/[0.12]',
  outline: 'text-[rgb(var(--text))] border-white/20 bg-white/[0.05] hover:bg-white/[0.11]',
  subtle: 'text-[rgb(var(--text-muted))] border-transparent bg-transparent hover:bg-white/[0.08]',
  danger: 'text-white border-danger/30 bg-danger/85 hover:bg-danger hover:shadow-[0_0_34px_-10px_rgba(239,68,68,0.9)]',
  success:
    'text-white border-success/30 bg-success/85 hover:bg-success hover:shadow-[0_0_34px_-10px_rgba(34,197,94,0.9)]',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'px-7 py-3.5 text-base gap-2.5',
  icon: 'h-10 w-10 justify-center',
};

export const GlassButton = forwardRef<HTMLButtonElement, Props>(function GlassButton(
  { className, variant = 'ghost', size = 'md', icon, loading, full, children, onClick, disabled, ...rest },
  ref,
) {
  const host = useRef<HTMLButtonElement | null>(null);

  const ripple = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = host.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const span = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    span.style.cssText = `position:absolute;border-radius:999px;pointer-events:none;background:rgba(255,255,255,.35);width:${size}px;height:${size}px;left:${
      e.clientX - rect.left - size / 2
    }px;top:${e.clientY - rect.top - size / 2}px;transform:scale(0);opacity:.6;animation:ripple .6s ease-out forwards`;
    el.appendChild(span);
    setTimeout(() => span.remove(), 620);
  };

  return (
    <button
      ref={(node) => {
        host.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }}
      onClick={(e) => {
        if (disabled || loading) return;
        ripple(e);
        onClick?.(e);
      }}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex select-none items-center overflow-hidden rounded-[15px] border font-medium',
        'transition-colors duration-200 active:scale-[0.97]',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full justify-center',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
});
