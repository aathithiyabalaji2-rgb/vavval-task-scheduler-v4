import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { GlassButton } from './GlassButton';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  icon?: ReactNode;
}

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', icon }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] grid place-items-center p-3 sm:p-6">
          <motion.div
            className="absolute inset-0 bg-[#03040a]/75"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn(
              'glass-strong glass-chrome glass-sheen relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden',
              SIZES[size],
            )}
            /* No animated `filter: blur()` here — it re-rasterises the whole
               dialog every frame. Transform + opacity are compositor-only. */
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[70%] -translate-x-1/2 rounded-full"
              style={{ background: 'radial-gradient(circle, rgb(var(--primary) / 0.32), transparent 70%)', filter: 'blur(36px)' }}
            />
            {(title || icon) && (
              <header className="relative flex items-start gap-3 border-b border-white/10 px-6 py-5">
                {icon && (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/[0.07] text-primary-400">
                    {icon}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-lg font-semibold">{title}</h2>
                  {subtitle && <p className="mt-0.5 text-[13px] text-[rgb(var(--text-muted))]">{subtitle}</p>}
                </div>
                <GlassButton size="icon" variant="subtle" onClick={onClose} aria-label="Close">
                  <X size={18} />
                </GlassButton>
              </header>
            )}
            <div className="no-scrollbar relative flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && (
              <footer className="relative flex items-center justify-end gap-2.5 border-t border-white/10 bg-white/[0.03] px-6 py-4">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', tone = 'danger', loading,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string;
  message: ReactNode; confirmLabel?: string; tone?: 'danger' | 'primary'; loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <GlassButton variant="ghost" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </GlassButton>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[rgb(var(--text-muted))]">{message}</p>
    </Modal>
  );
}
