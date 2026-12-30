import React, { useMemo, useState } from 'react';
import {
  MessageCircle,
  CheckCircle2,
  Clock,
  AlertOctagon,
  IndianRupee,
  Loader2,
} from 'lucide-react';
import { Gym, Member, PaymentMode, ReceiptData } from '../../types';
import { Modal } from '../ui/Modal';
import { ReceiptModal } from '../ui/ReceiptModal';
import { useToast } from '../ui/Toast';
import { supabase } from '../../lib/supabase';
import {
  addMonthsISO,
  buildReminderMessage,
  buildWhatsAppURL,
  DEFAULT_PLAN_PRICES,
  formatDateDDMMYYYY,
  formatINR,
  formatIndianPhone,
  generateReceiptNo,
  getDaysLeft,
  getInitials,
  MEMBERSHIP_PLANS,
  todayISO,
} from '../../lib/utils';

interface FeesViewProps {
  gym: Gym;
  members: Member[];
  onRefresh: () => Promise<void>;
}

export const FeesView: React.FC<FeesViewProps> = ({ gym, members, onRefresh }) => {
  const toast = useToast();
  const prices = { ...DEFAULT_PLAN_PRICES, ...(gym.plan_prices || {}) };

  const [payingMember, setPayingMember] = useState<Member | null>(null);
  const [renewPlan, setRenewPlan] = useState('1 Month');
  const [renewAmount, setRenewAmount] = useState(String(prices['1 Month']));
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  // Members due in 3 days OR already expired
  const dueList = useMemo(() => {
    return members
      .map((m) => ({ member: m, daysLeft: getDaysLeft(m.expiry_date) }))
      .filter((item) => item.daysLeft <= 3)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [members]);

  const totalDueAmount = useMemo(
    () => dueList.reduce((sum, item) => sum + Number(item.member.fee || 0), 0),
    [dueList]
  );

  const openMarkPaid = (m: Member) => {
    setPayingMember(m);
    setRenewPlan(m.plan || '1 Month');
    setRenewAmount(String(prices[m.plan] ?? m.fee ?? 1000));
    setPaymentMode('UPI');
  };

  const nextValidTill = useMemo(() => {
    if (!payingMember) return todayISO();
    const left = getDaysLeft(payingMember.expiry_date);
    // If still active, extend from existing expiry; if expired, start from today
    const baseDate = left >= 0 ? payingMember.expiry_date : todayISO();
    return addMonthsISO(baseDate, renewPlan);
  }, [payingMember, renewPlan]);

  const handleMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !payingMember) return;
    setSaving(true);
    try {
      const amount = Number(renewAmount) || 0;
      const receiptNo = generateReceiptNo();
      const paidAt = new Date().toISOString();

      const { error: uErr } = await supabase
        .from('members')
        .update({
          plan: renewPlan,
          fee: amount,
          expiry_date: nextValidTill,
        })
        .eq('id', payingMember.id);
      if (uErr) throw uErr;

      const { error: pErr } = await supabase.from('payments').insert({
        gym_id: gym.id,
        member_id: payingMember.id,
        receipt_no: receiptNo,
        plan: renewPlan,
        amount,
        mode: paymentMode,
        paid_at: paidAt,
        valid_till: nextValidTill,
        is_demo: false,
      });
      if (pErr) throw pErr;

      const newReceipt: ReceiptData = {
        gymName: gym.gym_name,
        gymCity: gym.city,
        gymPhone: gym.phone,
        gymLogoUrl: gym.logo_url,
        receiptNo,
        memberName: payingMember.name,
        memberPhone: payingMember.phone,
        plan: renewPlan,
        amount,
        mode: paymentMode,
        paidAt,
        validTill: nextValidTill,
      };

      setPayingMember(null);
      setReceipt(newReceipt);
      toast.success(`Payment received from ${payingMember.name}!`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Fees & Renewals</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">
            Members expiring within 3 days or already overdue
          </p>
        </div>
        <div className="glass-lime rounded-2xl px-4 py-2.5 inline-flex items-center gap-3 self-start sm:self-auto">
          <IndianRupee className="w-4 h-4 text-[#C6FF00]" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">Pending Recovery</p>
            <p className="font-display font-bold text-lg text-[#C6FF00] leading-tight">{formatINR(totalDueAmount)}</p>
          </div>
        </div>
      </div>

      {dueList.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-300 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="font-display font-bold text-xl">All Fees Collected!</h3>
          <p className="text-sm text-white/50">No expired memberships or renewals due in the next 3 days.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {dueList.map(({ member: m, daysLeft }) => {
            const expired = daysLeft < 0;
            const waMsg = buildReminderMessage({
              name: m.name,
              plan: m.plan,
              gymName: gym.gym_name,
              expiryDate: m.expiry_date,
              amount: m.fee,
            });
            return (
              <div
                key={m.id}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-white/20 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {m.photo_url ? (
                    <img src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0" />
                  ) : (
                    <div
                      className={`w-12 h-12 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                        expired ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {getInitials(m.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display font-bold text-base text-white truncate">{m.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          expired
                            ? 'bg-red-500/15 text-red-400 border-red-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {expired ? <AlertOctagon className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {expired
                          ? `${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? '' : 's'} overdue`
                          : daysLeft === 0
                          ? 'Due today'
                          : `Due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`}
                      </span>
                    </div>
                    <p className="text-xs text-white/55 mt-1 font-mono">
                      {formatIndianPhone(m.phone)} • {m.plan} • Exp: {formatDateDDMMYYYY(m.expiry_date)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:shrink-0">
                  <div className="sm:text-right sm:mr-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/45">Amount Due</p>
                    <p className="font-display font-bold text-xl text-[#C6FF00]">{formatINR(m.fee)}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:flex gap-2">
                    <a
                      href={buildWhatsAppURL(m.phone, waMsg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-[#25D366] text-xs font-bold transition whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" /> Send Reminder
                    </a>
                    <button
                      onClick={() => openMarkPaid(m)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] text-xs font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Paid
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mark Paid Modal */}
      <Modal
        open={Boolean(payingMember)}
        onClose={() => setPayingMember(null)}
        title="Mark Fee Paid & Renew"
        subtitle={payingMember ? `Renewing ${payingMember.name}` : undefined}
        size="md"
      >
        {payingMember && (
          <form onSubmit={handleMarkPaid} className="space-y-4">
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1.5">Renewal Plan</label>
              <div className="grid grid-cols-2 gap-2.5">
                {MEMBERSHIP_PLANS.map((mp) => (
                  <button
                    type="button"
                    key={mp.name}
                    onClick={() => {
                      setRenewPlan(mp.name);
                      setRenewAmount(String(prices[mp.name]));
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      renewPlan === mp.name
                        ? 'bg-[#C6FF00]/12 border-[#C6FF00]'
                        : 'bg-black/40 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-sm font-bold text-white">{mp.name}</p>
                    <p className="text-xs font-mono text-[#C6FF00] mt-0.5">{formatINR(prices[mp.name])}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Amount Collected (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={renewAmount}
                onChange={(e) => setRenewAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none font-mono text-lg font-bold text-[#C6FF00]"
              />
            </div>

            <div>
              <label className="text-xs text-white/60 font-medium block mb-1.5">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2.5">
                {(['UPI', 'Cash', 'Card'] as PaymentMode[]).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    onClick={() => setPaymentMode(mode)}
                    className={`py-3 rounded-xl text-sm font-bold border transition cursor-pointer ${
                      paymentMode === mode
                        ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                        : 'bg-black/40 border-white/10 text-white/70'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-emerald-200/80">New Validity Till</span>
              <span className="font-mono font-bold text-emerald-300 text-sm">{formatDateDDMMYYYY(nextValidTill)}</span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold flex items-center justify-center gap-2 lime-glow-sm cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving Payment...' : 'Confirm Payment & Generate Receipt'}
            </button>
          </form>
        )}
      </Modal>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
};
