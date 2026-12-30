import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  Clock,
  AlertOctagon,
  IndianRupee,
  Search,
  LogOut,
  Save,
  Loader2,
  RefreshCw,
  Ban,
  CalendarPlus,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Gym, PaymentRequest, PlatformSettings } from '../../types';
import { BrandLogo } from '../ui/BrandLogo';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { useToast } from '../ui/Toast';
import { supabase } from '../../lib/supabase';
import { formatDateDDMMYYYY, formatINR, getMonthShortLabel, isSafeHttpsUrl } from '../../lib/utils';

interface SuperAdminPanelProps {
  onLogout: () => void;
}

export const SuperAdminPanel: React.FC<SuperAdminPanelProps> = ({ onLogout }) => {
  const toast = useToast();
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({
    id: 1,
    razorpay_link_499: '',
    razorpay_link_999: '',
  });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingLinks, setSavingLinks] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [gymsRes, membersRes, reqRes, psRes] = await Promise.all([
        supabase.from('gyms').select('*').order('created_at', { ascending: false }),
        supabase.from('members').select('gym_id'),
        supabase.from('payment_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (gymsRes.error) throw gymsRes.error;
      setGyms((gymsRes.data || []) as Gym[]);

      const counts: Record<string, number> = {};
      (membersRes.data || []).forEach((row: { gym_id: string }) => {
        counts[row.gym_id] = (counts[row.gym_id] || 0) + 1;
      });
      setMemberCounts(counts);

      setRequests((reqRes.data || []) as PaymentRequest[]);
      if (psRes.data) setSettings(psRes.data as PlatformSettings);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const gymMap = useMemo(() => new Map(gyms.map((g) => [g.id, g])), [gyms]);

  const stats = useMemo(() => {
    const active = gyms.filter((g) => g.status === 'active');
    const trial = gyms.filter((g) => g.status === 'trial').length;
    const expired = gyms.filter((g) => g.status === 'expired' || g.status === 'suspended').length;
    const mrr = active.reduce((sum, g) => sum + (g.plan === 'pro' ? 999 : 499), 0);

    // Build 6-month MRR trend chart using gyms joined dates
    const now = new Date();
    const chartData: Array<{ label: string; mrr: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
      const monthLabel = getMonthShortLabel(new Date(now.getFullYear(), now.getMonth() - i, 1));
      const monthMrr = active
        .filter((g) => new Date(g.created_at) <= endOfMonth)
        .reduce((sum, g) => sum + (g.plan === 'pro' ? 999 : 499), 0);
      chartData.push({ label: monthLabel, mrr: monthMrr });
    }

    return { total: gyms.length, activeCount: active.length, trial, expired, mrr, chartData };
  }, [gyms]);

  const filteredGyms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gyms;
    return gyms.filter(
      (g) =>
        g.gym_name.toLowerCase().includes(q) ||
        g.owner_name.toLowerCase().includes(q) ||
        g.city.toLowerCase().includes(q) ||
        g.gym_code.toLowerCase().includes(q)
    );
  }, [gyms, search]);

  const handleActivate30 = async (gym: Gym) => {
    if (!supabase) return;
    setBusyId(gym.id);
    try {
      const base =
        gym.plan_ends_at && new Date(gym.plan_ends_at) > new Date()
          ? new Date(gym.plan_ends_at)
          : new Date();
      base.setDate(base.getDate() + 30);
      const { error } = await supabase
        .from('gyms')
        .update({ status: 'active', plan_ends_at: base.toISOString() })
        .eq('id', gym.id);
      if (error) throw error;
      toast.success(`${gym.gym_name} activated for 30 days!`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExtendTrial = async (gym: Gym) => {
    if (!supabase) return;
    setBusyId(gym.id);
    try {
      const base =
        gym.trial_ends_at && new Date(gym.trial_ends_at) > new Date()
          ? new Date(gym.trial_ends_at)
          : new Date();
      base.setDate(base.getDate() + 7);
      const { error } = await supabase
        .from('gyms')
        .update({ status: 'trial', trial_ends_at: base.toISOString() })
        .eq('id', gym.id);
      if (error) throw error;
      toast.success(`Extended ${gym.gym_name} trial by 7 days!`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspend = async (gym: Gym) => {
    if (!supabase) return;
    setBusyId(gym.id);
    try {
      const { data, error } = await supabase
        .from('gyms')
        .update({ status: 'suspended' })
        .eq('id', gym.id)
        .select('id, status')
        .single();
      if (error) throw error;
      if (!data || data.status !== 'suspended') {
        throw new Error('Could not suspend gym. Please verify Super Admin permissions.');
      }
      toast.success(`${gym.gym_name} suspended.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveRequest = async (req: PaymentRequest) => {
    if (!supabase) return;
    setBusyId(req.id);
    try {
      const gym = gymMap.get(req.gym_id);
      const base =
        gym?.plan_ends_at && new Date(gym.plan_ends_at) > new Date()
          ? new Date(gym.plan_ends_at)
          : new Date();
      base.setDate(base.getDate() + 30);

      const { error: rErr } = await supabase
        .from('payment_requests')
        .update({ status: 'approved' })
        .eq('id', req.id);
      if (rErr) throw rErr;

      const { error: gErr } = await supabase
        .from('gyms')
        .update({
          status: 'active',
          plan: req.plan,
          plan_ends_at: base.toISOString(),
        })
        .eq('id', req.gym_id);
      if (gErr) throw gErr;

      toast.success(`Approved! ${gym?.gym_name || 'Gym'} activated on ${req.plan.toUpperCase()} for 30 days.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRazorpayLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const link499 = settings.razorpay_link_499.trim();
    const link999 = settings.razorpay_link_999.trim();
    if ((link499 && !isSafeHttpsUrl(link499)) || (link999 && !isSafeHttpsUrl(link999))) {
      toast.error('Payment links must be valid https:// URLs.');
      return;
    }
    setSavingLinks(true);
    try {
      const { error } = await supabase.from('platform_settings').upsert({
        id: 1,
        razorpay_link_499: link499,
        razorpay_link_999: link999,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      toast.success('Razorpay payment links saved!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save links.');
    } finally {
      setSavingLinks(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      <header className="sticky top-0 z-30 bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C6FF00]/15 text-[#C6FF00] border border-[#C6FF00]/30 text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" /> Super Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/80 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-red-500/20 text-xs font-semibold text-white/80 hover:text-red-300 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Platform Overview</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">Manage all GymSuite gyms, approvals & SaaS revenue</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          <div className="glass-card rounded-3xl p-5">
            <p className="text-xs text-white/55 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-[#C6FF00]" /> Total Gyms</p>
            <AnimatedCounter value={stats.total} className="text-3xl font-display font-bold mt-2 block" />
          </div>
          <div className="glass-card rounded-3xl p-5">
            <p className="text-xs text-white/55 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Active Subs</p>
            <AnimatedCounter value={stats.activeCount} className="text-3xl font-display font-bold text-emerald-300 mt-2 block" />
          </div>
          <div className="glass-card rounded-3xl p-5">
            <p className="text-xs text-white/55 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-sky-400" /> Trial Gyms</p>
            <AnimatedCounter value={stats.trial} className="text-3xl font-display font-bold text-sky-300 mt-2 block" />
          </div>
          <div className="glass-card rounded-3xl p-5">
            <p className="text-xs text-white/55 flex items-center gap-1.5"><AlertOctagon className="w-3.5 h-3.5 text-red-400" /> Expired / Susp.</p>
            <AnimatedCounter value={stats.expired} className="text-3xl font-display font-bold text-red-400 mt-2 block" />
          </div>
          <div className="glass-lime rounded-3xl p-5 col-span-2 lg:col-span-1">
            <p className="text-xs text-[#C6FF00] font-semibold flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5" /> Monthly MRR</p>
            <AnimatedCounter
              value={stats.mrr}
              formatter={(v) => formatINR(Math.round(v))}
              className="text-3xl font-display font-bold text-white mt-2 block"
            />
          </div>
        </div>

        {/* MRR Chart + Razorpay Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-card rounded-3xl p-5 sm:p-6">
            <h3 className="font-display font-bold text-lg mb-4">SaaS MRR Growth (Last 6 Months)</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="rgba(255,255,255,0.45)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.45)" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ background: '#141414', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 12 }}
                    formatter={(v: number) => [formatINR(v), 'MRR']}
                  />
                  <Bar dataKey="mrr" fill="#C6FF00" radius={[8, 8, 4, 4]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <form onSubmit={handleSaveRazorpayLinks} className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Razorpay Payment Links</h3>
            <p className="text-xs text-white/50">
              Shown to gym owners inside their Subscription tab.
            </p>
            <div>
              <label className="text-xs text-white/60 block mb-1">Basic ₹499 Link</label>
              <input
                type="url"
                value={settings.razorpay_link_499}
                onChange={(e) => setSettings({ ...settings, razorpay_link_499: e.target.value })}
                placeholder="https://rzp.io/l/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 block mb-1">Pro ₹999 Link</label>
              <input
                type="url"
                value={settings.razorpay_link_999}
                onChange={(e) => setSettings({ ...settings, razorpay_link_999: e.target.value })}
                placeholder="https://rzp.io/l/..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={savingLinks}
              className="w-full py-2.5 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {savingLinks ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Payment Links
            </button>
          </form>
        </div>

        {/* Payment Requests */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg">
              Payment Requests ({requests.filter((r) => r.status === 'pending').length} pending)
            </h3>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-white/45">No payment requests yet.</p>
          ) : (
            <div className="space-y-2.5">
              {requests.map((req) => {
                const g = gymMap.get(req.gym_id);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4"
                  >
                    <div>
                      <p className="font-display font-bold text-white">
                        {g?.gym_name || 'Unknown Gym'}{' '}
                        <span className="text-xs font-mono text-white/45">({g?.owner_name || '—'})</span>
                      </p>
                      <p className="text-xs text-white/55 mt-0.5 capitalize">
                        {req.plan} Plan • <strong className="text-[#C6FF00] font-mono">{formatINR(req.amount)}</strong> • {formatDateDDMMYYYY(req.created_at)}
                      </p>
                    </div>
                    {req.status === 'pending' ? (
                      <button
                        onClick={() => handleApproveRequest(req)}
                        disabled={busyId === req.id}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {busyId === req.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Approve (+30 Days)
                      </button>
                    ) : (
                      <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 self-start sm:self-auto">
                        {req.status}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* All Gyms Table */}
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08]">
            <h3 className="font-display font-bold text-lg">All Gyms ({filteredGyms.length})</h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search gym, owner, city..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-white/45 bg-white/[0.02]">
                  <th className="py-3 px-5">Gym</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredGyms.map((g) => (
                  <tr key={g.id} className="hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-white">{g.gym_name}</p>
                      <p className="text-[11px] font-mono text-[#C6FF00]">{g.gym_code}</p>
                    </td>
                    <td className="py-3.5 px-4 text-white/75 text-xs">{g.owner_name}</td>
                    <td className="py-3.5 px-4 text-white/65 text-xs">{g.city || '—'}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold uppercase">{g.plan}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          g.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : g.status === 'trial'
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                            : 'bg-red-500/15 text-red-400 border-red-500/30'
                        }`}
                      >
                        {g.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">{memberCounts[g.id] || 0}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-white/55">{formatDateDDMMYYYY(g.created_at)}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => handleActivate30(g)}
                          disabled={busyId === g.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C6FF00] text-[#0A0A0A] text-[11px] font-bold cursor-pointer"
                          title="Activate 30 days"
                        >
                          <Zap className="w-3 h-3" /> 30d
                        </button>
                        <button
                          onClick={() => handleExtendTrial(g)}
                          disabled={busyId === g.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-bold cursor-pointer"
                          title="Extend Trial +7 days"
                        >
                          <CalendarPlus className="w-3 h-3" /> +7d
                        </button>
                        <button
                          onClick={() => handleSuspend(g)}
                          disabled={busyId === g.id || g.status === 'suspended'}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title={g.status === 'suspended' ? 'Already suspended' : 'Suspend'}
                        >
                          <Ban className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredGyms.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-sm text-white/45">
                      No gyms registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};
