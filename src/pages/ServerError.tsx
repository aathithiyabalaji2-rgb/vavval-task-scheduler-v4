import { motion } from 'framer-motion';
import { RotateCw, ServerCrash, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ServerError() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass glass-sheen max-w-md px-9 py-11 text-center"
      >
        <div
          className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[26px] border border-danger/25 bg-danger/12 text-danger"
          style={{ animation: 'floatY 5s ease-in-out infinite', boxShadow: '0 0 46px -14px rgba(239,68,68,0.9)' }}
        >
          <ServerCrash size={30} />
        </div>
        <p className="font-display text-6xl font-extrabold leading-none text-gradient">500</p>
        <h1 className="mt-4 font-display text-xl font-bold">The server had a moment</h1>
        <p className="mt-2 text-[13.5px] text-[rgb(var(--text-muted))]">
          Something failed on our side. Your tasks are safe — try again in a few seconds.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-[15px] border border-white/20 bg-gradient-to-br from-primary-500/85 to-secondary-500/70 px-5 py-2.5 text-sm font-medium text-white transition hover:shadow-[0_0_38px_-8px_rgb(var(--primary) / 0.95)]"
          >
            <RotateCw size={15} /> Retry
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-[15px] border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium transition hover:bg-white/[0.12]"
          >
            Dashboard
          </Link>
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-[11.5px] text-[rgb(var(--text-muted))]/70">
          <WifiOff size={12} /> If this keeps happening, check your network or status page.
        </p>
      </motion.div>
    </div>
  );
}
