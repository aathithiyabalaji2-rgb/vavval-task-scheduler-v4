import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { APP_NAME, TAGLINE } from '@/constants';

export default function BootScreen({ message = 'Preparing your workspace' }: { message?: string }) {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass glass-sheen flex flex-col items-center gap-4 px-10 py-9 text-center"
      >
        <div
          className="grid h-16 w-16 place-items-center rounded-[22px] border border-white/20 bg-gradient-to-br from-primary-500/80 to-secondary-500/60"
          style={{ boxShadow: '0 0 48px -10px rgb(var(--primary) / 1)', animation: 'floatY 4s ease-in-out infinite' }}
        >
          <Sparkles size={26} className="text-white" />
        </div>
        <div>
          <p className="font-display text-xl font-bold tracking-tight">{APP_NAME}</p>
          <p className="text-[12.5px] text-[rgb(var(--text-muted))]">{TAGLINE}</p>
        </div>
        <div className="mt-1 h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full w-1/3 rounded-full bg-gradient-to-r from-primary-500 to-secondary-400"
            animate={{ x: ['-100%', '320%'] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
          />
        </div>
        <p className="text-[11.5px] text-[rgb(var(--text-muted))]">{message}…</p>
      </motion.div>
    </div>
  );
}
