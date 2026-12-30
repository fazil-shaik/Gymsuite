import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LogOut,
  MessageCircle,
  Dumbbell,
  Calendar,
  Receipt,
  Phone,
  Award,
  RefreshCw,
} from 'lucide-react';
import { MemberPortalData } from '../types';
import { BrandLogo } from './ui/BrandLogo';
import { InstallAppButton } from './ui/InstallAppButton';
import {
  buildWhatsAppURL,
  formatDateDDMMYYYY,
  formatINR,
  formatIndianPhone,
  getDaysLeft,
  getInitials,
  getPlanMonths,
  getTodayWeekdayName,
} from '../lib/utils';

interface MemberPortalProps {
  data: MemberPortalData;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
}

export const MemberPortal: React.FC<MemberPortalProps> = ({ data, onRefresh, onLogout }) => {
  const [refreshing, setRefreshing] = useState(false);

  const daysLeft = getDaysLeft(data.member.expiry_date);
  const totalPlanDays = Math.max(30, getPlanMonths(data.member.plan) * 30);
  const progress = Math.max(0, Math.min(1, daysLeft / totalPlanDays));
  const expired = daysLeft < 0;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const todayName = getTodayWeekdayName();
  const todayWorkout = useMemo(() => {
    const days = data.workout_plan?.days || [];
    if (days.length === 0) return null;
    return days.find((d) => d.day.toLowerCase() === todayName.toLowerCase()) || days[0];
  }, [data.workout_plan, todayName]);

  // Build calendar for current month
  const calendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const presentDays = new Set<number>();

    (data.attendance || []).forEach((a) => {
      const d = new Date(a.checked_in_at);
      if (d.getMonth() === month && d.getFullYear() === year) {
        presentDays.add(d.getDate());
      }
    });

    return {
      monthLabel: now.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      firstDayOfWeek,
      daysInMonth,
      today: now.getDate(),
      presentDays,
    };
  }, [data.attendance]);

  const renewMessage = `Hi ${data.gym.owner_name}, I am ${data.member.name} (${formatIndianPhone(data.member.phone)}). I would like to renew my ${data.member.plan} membership at ${data.gym.gym_name}. Please share payment details! 💪`;
  const renewUrl = buildWhatsAppURL(data.gym.phone, renewMessage);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white pb-12">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/75 cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-red-500/20 text-xs font-semibold text-white/80 hover:text-red-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Exit
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* Welcome Card + Big Circular Days Left Ring */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-6 relative overflow-hidden ${
            expired ? 'bg-gradient-to-br from-red-950/80 to-[#141414] border border-red-500/35' : 'glass-lime'
          }`}
        >
          <div className="flex items-center gap-3.5 mb-6">
            {data.member.photo_url ? (
              <img
                src={data.member.photo_url}
                alt={data.member.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-[#C6FF00] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] font-display font-bold text-xl flex items-center justify-center shrink-0">
                {getInitials(data.member.name)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs text-white/60 uppercase tracking-wider font-semibold truncate">
                {data.gym.gym_name}
              </p>
              <h1 className="font-display font-bold text-2xl truncate">{data.member.name}</h1>
              <p className="text-xs text-[#C6FF00] font-mono">
                {data.member.plan} • Code: {data.gym.gym_code}
              </p>
            </div>
          </div>

          {/* Circular Days Left Ring */}
          <div className="flex flex-col items-center justify-center my-2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="11"
                />
                <motion.circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={expired ? '#f87171' : '#C6FF00'}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className={`text-4xl font-display font-bold leading-none ${expired ? 'text-red-400' : 'text-[#C6FF00]'}`}>
                  {expired ? Math.abs(daysLeft) : daysLeft}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-white/65 font-semibold mt-1">
                  {expired ? 'Days Overdue' : daysLeft === 1 ? 'Day Left' : 'Days Left'}
                </span>
              </div>
            </div>
            <p className="text-xs text-white/65 mt-3">
              Valid till <strong className="text-white font-mono">{formatDateDDMMYYYY(data.member.expiry_date)}</strong>
            </p>
          </div>

          {/* Renew on WhatsApp CTA */}
          <a
            href={renewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5a] text-[#0A0A0A] font-display font-bold text-sm transition"
          >
            <MessageCircle className="w-5 h-5" /> Renew on WhatsApp
          </a>
        </motion.div>

        <div className="flex justify-center">
          <InstallAppButton className="w-full" />
        </div>

        {/* Today's Workout */}
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-[#C6FF00]" /> Today’s Workout
            </h2>
            <span className="text-xs font-mono text-[#C6FF00]">{todayName}</span>
          </div>
          {!data.workout_plan || !todayWorkout ? (
            <p className="text-xs text-white/50">No workout plan assigned yet. Ask your trainer!</p>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#C6FF00]/10 border border-[#C6FF00]/25 px-4 py-2.5">
                <p className="text-[11px] uppercase tracking-wider text-[#C6FF00]/80 font-semibold">
                  {data.workout_plan.name}
                </p>
                <p className="font-display font-bold text-base text-white">{todayWorkout.focus}</p>
              </div>
              <ul className="space-y-2">
                {todayWorkout.exercises.map((ex, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 rounded-xl bg-white/[0.035] border border-white/[0.06] px-3.5 py-2.5 text-sm text-white/85"
                  >
                    <span className="w-6 h-6 rounded-lg bg-[#C6FF00]/15 text-[#C6FF00] text-xs font-mono font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Attendance Calendar */}
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#C6FF00]" /> Attendance
            </h2>
            <span className="text-xs font-semibold text-white/60">
              {calendar.monthLabel} • <strong className="text-[#C6FF00]">{calendar.presentDays.size} days</strong>
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-white/40 uppercase">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendar.firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: calendar.daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isPresent = calendar.presentDays.has(day);
              const isToday = day === calendar.today;
              return (
                <div
                  key={day}
                  className={`aspect-square rounded-xl flex items-center justify-center text-xs font-mono font-semibold border transition ${
                    isPresent
                      ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00] font-bold'
                      : isToday
                      ? 'bg-white/10 text-white border-[#C6FF00]/60'
                      : 'bg-white/[0.025] text-white/45 border-white/[0.05]'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        {/* Assigned Trainer */}
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-[#C6FF00]" /> Your Trainer
          </h2>
          {!data.trainer ? (
            <p className="text-xs text-white/50">No personal trainer assigned yet.</p>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.035] border border-white/[0.07] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] font-display font-bold flex items-center justify-center shrink-0">
                  {getInitials(data.trainer.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-base truncate">{data.trainer.name}</p>
                  <p className="text-xs text-[#C6FF00] truncate">{data.trainer.speciality}</p>
                </div>
              </div>
              {data.trainer.phone && (
                <a
                  href={`tel:+91${data.trainer.phone.replace(/\D/g, '').slice(-10)}`}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C6FF00]" /> Call
                </a>
              )}
            </div>
          )}
        </div>

        {/* Payment History */}
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#C6FF00]" /> Payment History
          </h2>
          {!data.payments || data.payments.length === 0 ? (
            <p className="text-xs text-white/50">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {data.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.035] border border-white/[0.06] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white text-sm">{p.plan}</p>
                    <p className="text-white/45 font-mono">{p.receipt_no} • {p.mode} • {formatDateDDMMYYYY(p.paid_at)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-bold text-base text-[#C6FF00]">{formatINR(p.amount)}</p>
                    {p.valid_till && (
                      <p className="text-[10px] text-white/45">Till {formatDateDDMMYYYY(p.valid_till)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
