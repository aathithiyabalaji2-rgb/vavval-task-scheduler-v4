import { motion } from 'framer-motion';
import { Compass, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TAGLINE } from '@/constants';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass glass-sheen max-w-md px-9 py-11 text-center"
      >
        <div
          className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[26px] border border-white/15 bg-white/[0.06] text-primary-400"
          style={{ animation: 'floatY 5s ease-in-out infinite', boxShadow: '0 0 48px -12px rgb(var(--primary) / 0.9)' }}
        >
          <Compass size={30} />
        </div>
        <p className="font-display text-6xl font-extrabold leading-none text-gradient">404</p>
        <h1 className="mt-4 font-display text-xl font-bold">This page drifted off course</h1>
        <p className="mt-2 text-[13.5px] text-[rgb(var(--text-muted))]">
          The screen you're looking for isn't part of the Task Scheduler module.
        </p>
        <Link
          to="/dashboard"
          className="mt-7 inline-flex items-center gap-2 rounded-[15px] border border-white/20 bg-gradient-to-br from-primary-500/85 to-secondary-500/70 px-6 py-3 text-sm font-medium text-white transition hover:shadow-[0_0_38px_-8px_rgb(var(--primary) / 0.95)]"
        >
          <Home size={16} /> Back to dashboard
        </Link>
        <p className="mt-6 text-[11.5px] text-[rgb(var(--text-muted))]/70">{TAGLINE}</p>
      </motion.div>
    </div>
  );
}
