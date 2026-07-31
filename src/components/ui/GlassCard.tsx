import { motion, type HTMLMotionProps } from 'framer-motion';
import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

type Props = HTMLMotionProps<'div'> & {
  hover?: boolean;
  strong?: boolean;
  sheen?: boolean;
  glow?: string;
  padded?: boolean;
};

export const GlassCard = forwardRef<HTMLDivElement, Props>(function GlassCard(
  { className, hover = true, strong = false, sheen = true, glow, padded = true, children, style, ...rest },
  ref,
) {
  return (
    <motion.div
      ref={ref}
      className={cn(
        strong ? 'glass-strong' : 'glass',
        sheen && 'glass-sheen',
        hover && 'glass-hover',
        padded && 'p-5 sm:p-6',
        'gpu',
        className,
      )}
      style={glow ? { ...style, boxShadow: `var(--shadow-card), 0 0 40px -20px ${glow}` } : style}
      {...rest}
    >
      {children}
    </motion.div>
  );
});
