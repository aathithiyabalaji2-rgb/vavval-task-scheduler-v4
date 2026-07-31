import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function Badge({
  children, color = '#8B5CF6', icon, className, dot, size = 'md',
}: {
  children: ReactNode; color?: string; icon?: ReactNode; className?: string; dot?: boolean; size?: 'sm' | 'md';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
        size === 'sm' ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11.5px]',
        className,
      )}
      style={{
        color,
        borderColor: `${color}55`,
        background: `${color}1f`,
        boxShadow: `0 0 18px -8px ${color}`,
      }}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />}
      {icon}
      {children}
    </span>
  );
}
