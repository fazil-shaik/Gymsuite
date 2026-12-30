import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Delete, CheckCircle2, XCircle, AlertCircle, Dumbbell } from 'lucide-react';
import { Gym, Member } from '../../types';
import { supabase } from '../../lib/supabase';
import { cleanIndianPhone, formatINR, getDaysLeft, getInitials } from '../../lib/utils';

interface CheckInDeskProps {
  gym: Gym;
  members: Member[];
  onExit: () => void;
  onCheckedIn: () => Promise<void>;
}

type KioskState =
  | { kind: 'idle' }
  | { kind: 'welcome'; member: Member; daysLeft: number }
  | { kind: 'expired'; member: Member; daysOverdue: number }
  | { kind: 'not_found'; phone: string };

export const CheckInDesk: React.FC<CheckInDeskProps> = ({ gym, members, onExit, onCheckedIn }) => {
  const [digits, setDigits] = useState('');
  const [state, setState] = useState<KioskState>({ kind: 'idle' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state.kind === 'idle') return;
    const timer = window.setTimeout(() => {
      setState({ kind: 'idle' });
      setDigits('');
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [state]);

  const handleDigit = (d: string) => {
    if (state.kind !== 'idle' || busy) return;
    if (digits.length < 10) setDigits((prev) => prev + d);
  };

  const handleBackspace = () => {
    if (state.kind !== 'idle' || busy) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (state.kind !== 'idle' || busy) return;
    setDigits('');
  };

  const handleCheckIn = async () => {
    if (digits.length < 10 || busy) return;
    setBusy(true);
    try {
      const cleaned = cleanIndianPhone(digits);
      const found = members.find((m) => cleanIndianPhone(m.phone) === cleaned);

      if (!found) {
        setState({ kind: 'not_found', phone: cleaned });
        return;
      }

      const left = getDaysLeft(found.expiry_date);
      if (left < 0) {
        setState({ kind: 'expired', member: found, daysOverdue: Math.abs(left) });
        return;
      }

      if (supabase) {
        await supabase.from('attendance').insert({
          gym_id: gym.id,
          member_id: found.id,
          checked_in_at: new Date().toISOString(),
          is_demo: false,
        });
        await onCheckedIn();
      }

      setState({ kind: 'welcome', member: found, daysLeft: left });
    } finally {
      setBusy(false);
    }
  };

  const formattedDisplay =
    digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

  return (
    <div className="min-h-screen bg-[#0A0A0A] relative overflow-hidden flex flex-col">
      {/* Exit Button */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/[0.06] bg-black/40 backdrop-blur-md">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-sm font-semibold text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Exit Kiosk
        </button>
        <div className="flex items-center gap-2.5">
          {gym.logo_url ? (
            <img src={gym.logo_url} alt={gym.gym_name} className="w-8 h-8 rounded-lg object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center">
              <Dumbbell className="w-4 h-4 -rotate-12 stroke-[2.5]" />
            </div>
          )}
          <span className="font-display font-bold text-sm sm:text-base">{gym.gym_name}</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-[#C6FF00]">
          <span className="w-2 h-2 rounded-full bg-[#C6FF00] animate-pulse" /> CHECK-IN DESK
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative">
        <AnimatePresence mode="wait">
          {state.kind === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-sm space-y-6"
            >
              <div className="text-center space-y-1.5">
                <h1 className="text-3xl sm:text-4xl font-display font-bold">Member Check-in</h1>
                <p className="text-sm text-white/55">Enter your 10-digit mobile number</p>
              </div>

              {/* Number display */}
              <div className="rounded-3xl bg-white/[0.04] border border-white/15 px-5 py-5 text-center">
                <p className="text-3xl sm:text-4xl font-mono font-bold tracking-wider min-h-[44px] flex items-center justify-center gap-2">
                  <span className="text-white/35 text-xl">+91</span>
                  <span className={digits ? 'text-[#C6FF00]' : 'text-white/20'}>
                    {formattedDisplay || '00000 00000'}
                  </span>
                </p>
              </div>

              {/* Big Keypad */}
              <div className="grid grid-cols-3 gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    onClick={() => handleDigit(d)}
                    className="h-16 sm:h-18 rounded-2xl bg-white/[0.06] hover:bg-white/[0.13] active:scale-95 border border-white/10 font-display font-bold text-2xl sm:text-3xl text-white transition cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
                <button
                  onClick={handleClear}
                  className="h-16 sm:h-18 rounded-2xl bg-white/[0.03] hover:bg-white/[0.09] active:scale-95 border border-white/10 text-xs font-bold uppercase tracking-wider text-white/60 transition cursor-pointer"
                >
                  Clear
                </button>
                <button
                  onClick={() => handleDigit('0')}
                  className="h-16 sm:h-18 rounded-2xl bg-white/[0.06] hover:bg-white/[0.13] active:scale-95 border border-white/10 font-display font-bold text-2xl sm:text-3xl text-white transition cursor-pointer"
                >
                  0
                </button>
                <button
                  onClick={handleBackspace}
                  className="h-16 sm:h-18 rounded-2xl bg-white/[0.03] hover:bg-white/[0.09] active:scale-95 border border-white/10 flex items-center justify-center text-white/75 transition cursor-pointer"
                  aria-label="Backspace"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>

              <button
                onClick={handleCheckIn}
                disabled={digits.length < 10 || busy}
                className="w-full py-4 sm:py-5 rounded-2xl bg-[#C6FF00] hover:brightness-110 disabled:opacity-35 text-[#0A0A0A] font-display font-bold text-xl lime-glow transition cursor-pointer"
              >
                {busy ? 'Checking...' : 'CHECK IN'}
              </button>
            </motion.div>
          )}

          {state.kind === 'welcome' && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-gradient-to-br from-emerald-950 via-[#052e16] to-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="space-y-6 max-w-md">
                <div className="relative mx-auto w-32 h-32 sm:w-40 sm:h-40">
                  {state.member.photo_url ? (
                    <img
                      src={state.member.photo_url}
                      alt={state.member.name}
                      className="w-full h-full rounded-full object-cover border-4 border-[#C6FF00] shadow-[0_0_50px_rgba(198,255,0,0.45)]"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center font-display font-bold text-5xl shadow-[0_0_50px_rgba(198,255,0,0.45)]">
                      {getInitials(state.member.name)}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-11 h-11 rounded-full bg-emerald-400 text-[#0A0A0A] flex items-center justify-center border-4 border-[#052e16]">
                    <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                  </div>
                </div>
                <div>
                  <p className="text-emerald-300 font-mono text-sm uppercase tracking-widest">Check-in Confirmed</p>
                  <h2 className="text-4xl sm:text-5xl font-display font-bold text-white mt-2">
                    Welcome {state.member.name}!
                  </h2>
                  <p className="text-2xl sm:text-3xl font-display font-bold text-[#C6FF00] mt-3">
                    {state.daysLeft} {state.daysLeft === 1 ? 'day' : 'days'} left
                  </p>
                  <p className="text-sm text-white/60 mt-2">{state.member.plan} • Have a great workout! 💪</p>
                </div>
                <div className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden mx-auto">
                  <motion.div
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 4, ease: 'linear' }}
                    className="h-full bg-[#C6FF00]"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {state.kind === 'expired' && (
            <motion.div
              key="expired"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-gradient-to-br from-red-950 via-[#450a0a] to-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="space-y-6 max-w-md">
                <div className="w-28 h-28 rounded-full bg-red-500/20 border-4 border-red-400 mx-auto flex items-center justify-center text-red-400 shadow-[0_0_50px_rgba(248,113,113,0.35)]">
                  <XCircle className="w-16 h-16" />
                </div>
                <div>
                  <p className="text-red-300 font-mono text-sm uppercase tracking-widest">
                    Expired {state.daysOverdue} day{state.daysOverdue === 1 ? '' : 's'} ago
                  </p>
                  <h2 className="text-4xl sm:text-5xl font-display font-bold text-white mt-2">
                    Plan Expired
                  </h2>
                  <p className="text-lg sm:text-2xl text-red-200 mt-3 font-semibold">
                    {state.member.name}, please pay{' '}
                    <span className="text-white font-bold underline decoration-red-400">
                      {formatINR(state.member.fee)}
                    </span>{' '}
                    at the desk
                  </p>
                </div>
                <div className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden mx-auto">
                  <motion.div
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 4, ease: 'linear' }}
                    className="h-full bg-red-400"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {state.kind === 'not_found' && (
            <motion.div
              key="not_found"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-gradient-to-br from-amber-950 via-[#2a1a05] to-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="space-y-5 max-w-md">
                <div className="w-24 h-24 rounded-full bg-amber-500/20 border-4 border-amber-400 mx-auto flex items-center justify-center text-amber-300">
                  <AlertCircle className="w-12 h-12" />
                </div>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">Number Not Found</h2>
                <p className="text-amber-100/80 text-base">
                  +91 {state.phone} is not registered yet. Please speak with the reception desk.
                </p>
                <div className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden mx-auto">
                  <motion.div
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 4, ease: 'linear' }}
                    className="h-full bg-amber-400"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
