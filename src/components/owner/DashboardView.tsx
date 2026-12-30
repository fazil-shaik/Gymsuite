import React, { useMemo, useState } from 'react';
import {
  Users,
  Clock,
  AlertOctagon,
  IndianRupee,
  MessageCircle,
  Copy,
  Check,
  Sparkles,
  ScanLine,
  UserPlus,
  TrendingUp,
  Activity,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Attendance, Gym, Member, OwnerTab, Payment } from '../../types';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { useToast } from '../ui/Toast';
import {
  buildReminderMessage,
  buildWhatsAppURL,
  formatDateDDMMYYYY,
  formatINR,
  formatTime12h,
  getDaysLeft,
  getInitials,
  getMonthShortLabel,
} from '../../lib/utils';
import { loadDemoDataForGym } from '../../lib/demoData';

interface DashboardViewProps {
  gym: Gym;
  members: Member[];
  payments: Payment[];
  attendance: Attendance[];
  onTabChange: (tab: OwnerTab) => void;
  onRefresh: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  gym,
  members,
  payments,
  attendance,
  onTabChange,
  onRefresh,
}) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const memberMap = useMemo(() => {
    const map = new Map<string, Member>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const stats = useMemo(() => {
    const now = new Date();
    let active = 0;
    let dueToday = 0;
    let expired = 0;

    members.forEach((m) => {
      const left = getDaysLeft(m.expiry_date);
      if (left < 0) expired += 1;
      else active += 1;
      if (left === 0 || left === 1) dueToday += 1;
    });

    const thisMonthIncome = payments.reduce((sum, p) => {
      const d = new Date(p.paid_at);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
        return sum + Number(p.amount || 0);
      }
      return sum;
    }, 0);

    return { active, dueToday, expired, thisMonthIncome };
  }, [members, payments]);

  const monthlyIncomeData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; label: string; income: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      buckets.push({ key, label: getMonthShortLabel(d), income: 0 });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    payments.forEach((p) => {
      const d = new Date(p.paid_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const b = map.get(key);
      if (b) b.income += Number(p.amount || 0);
    });
    return buckets;
  }, [payments]);

  const expiringSoon = useMemo(() => {
    return members
      .filter((m) => {
        const left = getDaysLeft(m.expiry_date);
        return left >= 0 && left <= 7;
      })
      .sort((a, b) => getDaysLeft(a.expiry_date) - getDaysLeft(b.expiry_date))
      .slice(0, 6);
  }, [members]);

  const recentCheckIns = useMemo(() => {
    return [...attendance]
      .sort((a, b) => new Date(b.checked_in_at).getTime() - new Date(a.checked_in_at).getTime())
      .slice(0, 6);
  }, [attendance]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(gym.gym_code);
      setCopied(true);
      toast.success(`Gym Code ${gym.gym_code} copied!`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Gym Code: ${gym.gym_code}`);
    }
  };

  const handleQuickLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      const res = await loadDemoDataForGym(gym.id, gym.plan_prices);
      await onRefresh();
      toast.success(`Loaded ${res.membersAdded} demo members, ${res.paymentsAdded} payments & ${res.checkInsAdded} check-ins!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load demo data.');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {gym.logo_url ? (
            <img
              src={gym.logo_url}
              alt={gym.gym_name}
              className="w-14 h-14 rounded-2xl object-cover border border-white/15 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center font-display font-bold text-xl lime-glow-sm shrink-0">
              {getInitials(gym.gym_name)}
            </div>
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">{gym.gym_name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <button
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-mono font-bold hover:bg-[#C6FF00]/20 transition cursor-pointer"
              >
                GYM CODE: {gym.gym_code}
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
              <span className="text-xs text-white/50">• {gym.city}</span>
              <span
                className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                  gym.status === 'active'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : gym.status === 'trial'
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    : 'bg-red-500/15 text-red-300 border-red-500/30'
                }`}
              >
                {gym.status}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onTabChange('checkin')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-sm font-semibold transition cursor-pointer"
          >
            <ScanLine className="w-4 h-4 text-[#C6FF00]" /> Check-in Desk
          </button>
          <button
            onClick={() => onTabChange('members')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] text-sm font-bold lime-glow-sm transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Add Member
          </button>
        </div>
      </div>

      {/* Empty State Banner for fresh gyms */}
      {members.length === 0 && (
        <div className="glass-lime rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C6FF00] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Quick Start
            </div>
            <h3 className="font-display font-bold text-lg text-white">Want to see GymSuite filled with real data?</h3>
            <p className="text-xs sm:text-sm text-white/65">
              Load 15 realistic Indian demo members, 2 trainers, 6 months of payments & check-ins. You can clear them anytime in Settings.
            </p>
          </div>
          <button
            onClick={handleQuickLoadDemo}
            disabled={loadingDemo}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-bold text-sm transition cursor-pointer disabled:opacity-60"
          >
            {loadingDemo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loadingDemo ? 'Loading...' : 'Load Demo Data'}
          </button>
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <div className="glass-card rounded-3xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-white/55">Active Members</span>
            <div className="w-9 h-9 rounded-xl bg-[#C6FF00]/12 text-[#C6FF00] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <AnimatedCounter
            value={stats.active}
            className="text-3xl sm:text-4xl font-display font-bold text-white"
          />
          <p className="text-[11px] text-white/45 mt-1">{members.length} total registered</p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-white/55">Fees Due Today</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <AnimatedCounter
            value={stats.dueToday}
            className="text-3xl sm:text-4xl font-display font-bold text-amber-300"
          />
          <p className="text-[11px] text-white/45 mt-1">Due today or tomorrow</p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-white/55">Expired Members</span>
            <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-400 flex items-center justify-center">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <AnimatedCounter
            value={stats.expired}
            className="text-3xl sm:text-4xl font-display font-bold text-red-400"
          />
          <button
            onClick={() => onTabChange('fees')}
            className="text-[11px] text-[#C6FF00] hover:underline mt-1 cursor-pointer"
          >
            Send reminders →
          </button>
        </div>

        <div className="glass-lime rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#C6FF00]/85">This Month Income</span>
            <div className="w-9 h-9 rounded-xl bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center">
              <IndianRupee className="w-4 h-4 stroke-[2.5]" />
            </div>
          </div>
          <AnimatedCounter
            value={stats.thisMonthIncome}
            formatter={(v) => formatINR(Math.round(v))}
            className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white"
          />
          <p className="text-[11px] text-white/55 mt-1">Collected in {getMonthShortLabel(new Date())}</p>
        </div>
      </div>

      {/* 6-Month Bar Chart */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#C6FF00]" /> Last 6 Months Income
            </h2>
            <p className="text-xs text-white/50 mt-0.5">Total fee collections across UPI, Cash & Card</p>
          </div>
          <span className="text-xs font-mono font-bold text-[#C6FF00] bg-[#C6FF00]/10 border border-[#C6FF00]/25 px-3 py-1 rounded-full">
            {formatINR(monthlyIncomeData.reduce((s, d) => s + d.income, 0))} Total
          </span>
        </div>

        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyIncomeData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                stroke="rgba(255,255,255,0.45)"
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  backgroundColor: '#141414',
                  border: '1px solid rgba(198,255,0,0.35)',
                  borderRadius: '14px',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(value: number) => [formatINR(value), 'Income']}
              />
              <Bar dataKey="income" radius={[10, 10, 4, 4]} maxBarSize={56}>
                {monthlyIncomeData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={index === monthlyIncomeData.length - 1 ? '#C6FF00' : 'rgba(255,255,255,0.18)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid: Expiring in 7 days + Recent Check-ins */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Expiring Soon */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-300" /> Expiring in Next 7 Days
            </h3>
            <button
              onClick={() => onTabChange('fees')}
              className="text-xs font-semibold text-[#C6FF00] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>

          {expiringSoon.length === 0 ? (
            <div className="py-10 text-center text-sm text-white/45">
              No memberships expiring in the next 7 days 🎉
            </div>
          ) : (
            <div className="space-y-2.5">
              {expiringSoon.map((m) => {
                const left = getDaysLeft(m.expiry_date);
                const msg = buildReminderMessage({
                  name: m.name,
                  plan: m.plan,
                  gymName: gym.gym_name,
                  expiryDate: m.expiry_date,
                  amount: m.fee,
                });
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] p-3 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {m.photo_url ? (
                        <img src={m.photo_url} alt={m.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(m.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{m.name}</p>
                        <p className="text-xs text-amber-300">
                          {left === 0 ? 'Expires today' : left === 1 ? '1 day left' : `${left} days left`} • {formatDateDDMMYYYY(m.expiry_date)}
                        </p>
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppURL(m.phone, msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#25D366] text-xs font-bold border border-[#25D366]/30 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Remind
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Check-ins */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#C6FF00]" /> Recent Check-ins
            </h3>
            <button
              onClick={() => onTabChange('checkin')}
              className="text-xs font-semibold text-[#C6FF00] hover:underline cursor-pointer"
            >
              Open Kiosk
            </button>
          </div>

          {recentCheckIns.length === 0 ? (
            <div className="py-10 text-center text-sm text-white/45">
              No check-ins recorded yet. Open Check-in Desk to start!
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentCheckIns.map((a) => {
                const m = memberMap.get(a.member_id);
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {m?.photo_url ? (
                        <img src={m.photo_url} alt={m.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/12 text-[#C6FF00] font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(m?.name || 'M')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{m?.name || 'Member'}</p>
                        <p className="text-xs text-white/45">{m?.plan || '—'}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono text-[#C6FF00]">{formatTime12h(a.checked_in_at)}</p>
                      <p className="text-[10px] text-white/45">{formatDateDDMMYYYY(a.checked_in_at)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
