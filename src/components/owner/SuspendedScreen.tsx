import React, { useState } from 'react';
import { Ban, Loader2, LogOut, Mail, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { Gym } from '../../types';
import { SUPER_ADMIN_EMAIL } from '../../config';
import { BrandLogo } from '../ui/BrandLogo';

interface SuspendedScreenProps {
  gym: Gym;
  onCheckStatus: () => Promise<void>;
  onLogout: () => void;
}

export const SuspendedScreen: React.FC<SuspendedScreenProps> = ({
  gym,
  onCheckStatus,
  onLogout,
}) => {
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await onCheckStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern text-white flex flex-col relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[340px] rounded-full bg-red-500/12 blur-[120px]" />
      </div>

      <header className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        <BrandLogo size="md" />
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-red-500/20 text-xs font-semibold text-white/80 hover:text-red-300 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md glass-card-strong rounded-3xl p-7 sm:p-8 border border-red-500/30 shadow-2xl text-center space-y-6"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/15 border border-red-500/35 text-red-400 flex items-center justify-center">
            <Ban className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-[11px] font-bold uppercase tracking-wider">
              Account Suspended
            </span>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {gym.gym_name}
            </h1>
            <p className="text-xs font-mono text-white/50">
              Gym Code: {gym.gym_code}
            </p>
          </div>

          <p className="text-sm text-white/70 leading-relaxed">
            Your gym account has been suspended by the GymSuite administrator. Access to the owner dashboard, check-in desk, and member portal is temporarily paused.
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              onClick={handleCheck}
              disabled={checking}
              className="w-full py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-sm font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              {checking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {checking ? 'Checking status...' : 'Check Status Again'}
            </button>

            <a
              href={`mailto:${SUPER_ADMIN_EMAIL}?subject=${encodeURIComponent(
                `Suspended Gym Account - ${gym.gym_name} (${gym.gym_code})`
              )}`}
              className="w-full py-3 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-sm font-semibold text-red-300 flex items-center justify-center gap-2 transition"
            >
              <Mail className="w-4 h-4" /> Contact Administrator
            </a>

            <button
              onClick={onLogout}
              className="w-full py-2.5 rounded-2xl text-xs font-semibold text-white/55 hover:text-white transition cursor-pointer"
            >
              Sign out of this account
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
};
