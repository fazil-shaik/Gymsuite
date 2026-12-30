import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { IndianRupee, Users, CreditCard, TrendingUp } from 'lucide-react';
import { Member, Payment } from '../../types';
import { formatINR, getMonthShortLabel } from '../../lib/utils';
import { AnimatedCounter } from '../ui/AnimatedCounter';

interface ReportsViewProps {
  members: Member[];
  payments: Payment[];
}

const PIE_COLORS = ['#C6FF00', '#38BDF8', '#A78BFA', '#FB923C'];

export const ReportsView: React.FC<ReportsViewProps> = ({ members, payments }) => {
  const analytics = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; income: number; newMembers: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: getMonthShortLabel(d), income: 0, newMembers: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));

    const modeMap = new Map<string, number>();
    let totalIncome = 0;

    payments.forEach((p) => {
      const amt = Number(p.amount || 0);
      totalIncome += amt;
      const d = new Date(p.paid_at);
      const b = map.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.income += amt;
      const mode = p.mode || 'UPI';
      modeMap.set(mode, (modeMap.get(mode) || 0) + amt);
    });

    members.forEach((m) => {
      const d = new Date(m.created_at || `${m.start_date}T00:00:00`);
      const b = map.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.newMembers += 1;
    });

    const modeData = Array.from(modeMap.entries()).map(([name, value]) => ({ name, value }));
    const avgRevenue = payments.length > 0 ? totalIncome / payments.length : 0;

    return { months, modeData, totalIncome, avgRevenue };
  }, [members, payments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Income & Growth Reports</h1>
        <p className="text-xs sm:text-sm text-white/55 mt-0.5">
          Track revenue trends, payment mode split, and new member sign-ups
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-lime rounded-3xl p-5">
          <p className="text-xs text-[#C6FF00]/85 font-medium flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5" /> Total Revenue Recorded
          </p>
          <AnimatedCounter
            value={analytics.totalIncome}
            formatter={(v) => formatINR(Math.round(v))}
            className="text-3xl font-display font-bold text-white mt-2 block"
          />
          <p className="text-[11px] text-white/50 mt-1">{payments.length} transactions</p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs text-white/55 font-medium flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#C6FF00]" /> Average Payment Value
          </p>
          <AnimatedCounter
            value={analytics.avgRevenue}
            formatter={(v) => formatINR(Math.round(v))}
            className="text-3xl font-display font-bold text-white mt-2 block"
          />
          <p className="text-[11px] text-white/50 mt-1">Per receipt</p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs text-white/55 font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#C6FF00]" /> Total Members
          </p>
          <AnimatedCounter
            value={members.length}
            className="text-3xl font-display font-bold text-white mt-2 block"
          />
          <p className="text-[11px] text-white/50 mt-1">All-time registered</p>
        </div>
      </div>

      {/* Income by Month */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <h3 className="font-display font-bold text-lg mb-5">Income by Month (Last 6 Months)</h3>
        <div className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.months} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                contentStyle={{ background: '#141414', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 14 }}
                formatter={(v: number) => [formatINR(v), 'Income']}
              />
              <Bar dataKey="income" fill="#C6FF00" radius={[10, 10, 4, 4]} maxBarSize={52} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Payment Mode Split */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-[#C6FF00]" /> Payment Mode Split
          </h3>
          {analytics.modeData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-white/45">
              No payment data yet.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="w-48 h-48 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.modeData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {analytics.modeData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#141414', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12 }}
                      formatter={(v: number) => formatINR(v)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-2.5">
                {analytics.modeData.map((entry, i) => {
                  const pct = analytics.totalIncome > 0 ? Math.round((entry.value / analytics.totalIncome) * 100) : 0;
                  return (
                    <div key={entry.name} className="flex items-center justify-between text-sm rounded-xl bg-white/[0.03] px-3.5 py-2.5 border border-white/[0.06]">
                      <span className="flex items-center gap-2.5 font-medium">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {entry.name}
                      </span>
                      <span className="font-mono font-bold text-white">
                        {formatINR(entry.value)} <span className="text-white/45 text-xs">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* New Members per Month */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-[#C6FF00]" /> New Members per Month
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.months} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="limeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C6FF00" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#C6FF00" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis stroke="rgba(255,255,255,0.45)" tick={{ fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#141414', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 12 }}
                  formatter={(v: number) => [v, 'New Members']}
                />
                <Area type="monotone" dataKey="newMembers" stroke="#C6FF00" strokeWidth={2.5} fill="url(#limeGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
