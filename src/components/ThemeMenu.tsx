import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gauge, Palette } from 'lucide-react';
import { useState } from 'react';
import { FX_TIERS, THEMES } from '@/constants/themes';
import { useUI } from '@/contexts/UIContext';
import { cn } from '@/utils/cn';
import { GlassButton } from '@/components/ui';

/** Theme + performance picker. Lives in the topbar next to notifications. */
export default function ThemeMenu() {
  const { theme, fx, set } = useUI();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <GlassButton
        size="icon"
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-label="Theme and performance"
        aria-expanded={open}
      >
        <Palette size={17} />
      </GlassButton>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14 }}
              className="glass-strong glass-chrome absolute right-0 top-12 z-20 w-[292px] overflow-hidden p-0"
            >
              <div className="border-b border-white/10 px-4 py-3">
                <p className="font-display text-sm font-semibold">Theme</p>
                <p className="text-[11.5px] text-[rgb(var(--text-muted))]">Six palettes, applied instantly</p>
              </div>

              <div className="max-h-[280px] space-y-1 overflow-y-auto p-2">
                {THEMES.map((t) => {
                  const active = t.value === theme;
                  return (
                    <button
                      key={t.value}
                      onClick={() => set('theme', t.value)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[13px] border px-3 py-2.5 text-left transition',
                        active
                          ? 'border-white/25 bg-white/[0.09]'
                          : 'border-transparent hover:bg-white/[0.06]',
                      )}
                    >
                      <span className="flex shrink-0 -space-x-1.5">
                        {t.swatch.map((c) => (
                          <span
                            key={c}
                            className="h-4 w-4 rounded-full border border-black/30"
                            style={{ background: c }}
                          />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{t.label}</span>
                        <span className="block truncate text-[11px] text-[rgb(var(--text-muted))]">{t.hint}</span>
                      </span>
                      {active && <Check size={15} className="shrink-0 text-primary-400" />}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-white/10 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium uppercase tracking-wider text-[rgb(var(--text-muted))]">
                  <Gauge size={12} /> Performance
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {FX_TIERS.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => set('fx', t.value)}
                      title={t.hint}
                      className={cn(
                        'rounded-[11px] border px-2 py-1.5 text-[12px] font-medium transition',
                        fx === t.value
                          ? 'border-primary/50 bg-primary/20 text-[rgb(var(--text))]'
                          : 'border-white/12 bg-white/[0.04] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text))]',
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[rgb(var(--text-muted))]">
                  {FX_TIERS.find((t) => t.value === fx)?.hint}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
