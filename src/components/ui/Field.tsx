import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

const base =
  'peer w-full rounded-[15px] border border-white/15 bg-white/[0.06] px-4 text-sm text-[rgb(var(--text))] ' +
  'outline-none transition-colors duration-200 placeholder:text-[rgb(var(--text-muted))]/70 ' +
  'hover:border-white/25 focus:border-secondary/70 focus:bg-white/[0.09] ' +
  'focus:shadow-[0_0_0_4px_rgb(var(--secondary) / 0.14),0_0_28px_-8px_rgb(var(--secondary) / 0.75)]';

function Shell({
  label, error, hint, children, id, className,
}: { label?: string; error?: string; hint?: ReactNode; children: ReactNode; id?: string; className?: string }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-[12.5px] font-medium tracking-wide text-[rgb(var(--text-muted))]">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="flex items-center gap-1.5 text-xs text-danger animate-[floatY_0.01s]">
          <AlertCircle size={13} /> {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[rgb(var(--text-muted))]/80">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string; error?: string; hint?: ReactNode; icon?: ReactNode; wrapClass?: string;
};

export const GlassInput = forwardRef<HTMLInputElement, InputProps>(function GlassInput(
  { label, error, hint, icon, className, wrapClass, id, ...rest }, ref,
) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <Shell label={label} error={error} hint={hint} id={inputId} className={wrapClass}>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--text-muted))] transition-colors peer-focus:text-secondary">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(base, 'h-11', icon && 'pl-10', error && 'border-danger/60 focus:border-danger', className)}
          {...rest}
        />
      </div>
    </Shell>
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: ReactNode };

export const GlassTextarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function GlassTextarea(
  { label, error, hint, className, id, rows = 3, ...rest }, ref,
) {
  const auto = useId();
  const tid = id ?? auto;
  return (
    <Shell label={label} error={error} hint={hint} id={tid}>
      <textarea
        ref={ref}
        id={tid}
        rows={rows}
        className={cn(base, 'resize-y py-3 leading-relaxed', error && 'border-danger/60', className)}
        {...rest}
      />
    </Shell>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string; error?: string; hint?: ReactNode; options: { value: string | number; label: string }[];
};

export const GlassSelect = forwardRef<HTMLSelectElement, SelectProps>(function GlassSelect(
  { label, error, hint, className, id, options, ...rest }, ref,
) {
  const auto = useId();
  const sid = id ?? auto;
  return (
    <Shell label={label} error={error} hint={hint} id={sid}>
      <select
        ref={ref}
        id={sid}
        className={cn(base, 'h-11 cursor-pointer appearance-none pr-9', error && 'border-danger/60', className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2394A3B8' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 14px center',
        }}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#0F172A] text-white">
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
});
