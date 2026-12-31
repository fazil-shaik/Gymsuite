import React, { useState } from 'react';
import { Crown, ExternalLink, CheckCircle2, Clock, Loader2, Check } from 'lucide-react';
import { Gym, PaymentRequest, PlatformSettings, SubscriptionPlan } from '../../types';
import { CurrencyToggle } from '../ui/CurrencyToggle';
import { useToast } from '../ui/Toast';
import { supabase } from '../../lib/supabase';
import { useCurrency } from '../../lib/currency';
import { formatDateDDMMYYYY, formatINR, getDaysLeft, isSafeHttpsUrl } from '../../lib/utils';

interface SubscriptionViewProps {
  gym: Gym;
  platformSettings: PlatformSettings | null;
  paymentRequests: PaymentRequest[];
  onRefresh: () => Promise<void>;
}

export const SubscriptionView: React.FC<SubscriptionViewProps> = ({
  gym,
  platformSettings,
  paymentRequests,
  onRefresh,
}) => {
  const toast = useToast();
  const { currency, setCurrency, rate, isLiveRate, formatPrice, formatConverted } = useCurrency();
  const [submitting, setSubmitting] = useState<SubscriptionPlan | null>(null);
  const currentPlanPrice = gym.plan === 'basic' ? 499 : 999;

  const trialDaysLeft = Math.max(0, getDaysLeft(gym.trial_ends_at));
  const activeDaysLeft = gym.plan_ends_at ? Math.max(0, getDaysLeft(gym.plan_ends_at)) : 0;

  const link499 = platformSettings?.razorpay_link_499 || '';
  const link999 = platformSettings?.razorpay_link_999 || '';

  const handlePayClick = (plan: SubscriptionPlan) => {
    const link = plan === 'basic' ? link499 : link999;
    if (!link) {
      toast.info(
        `Razorpay link for ₹${plan === 'basic' ? 499 : 999} is not configured yet. Ask the Super Admin to add it, or tap "I have paid" once settled.`
      );
      return;
    }
    if (!isSafeHttpsUrl(link)) {
      toast.error('The configured payment link is invalid. Please contact the Super Admin.');
      return;
    }
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  const handleIHavePaid = async (plan: SubscriptionPlan) => {
    if (!supabase) return;
    setSubmitting(plan);
    try {
      const amount = plan === 'basic' ? 499 : 999;
      const { error } = await supabase.from('payment_requests').insert({
        gym_id: gym.id,
        plan,
        amount,
        status: 'pending',
      });
      if (error) throw error;
      toast.success('Payment request submitted! Super Admin will verify & activate your plan shortly.');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit payment request.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Subscription</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">Manage your GymSuite SaaS plan & renewals</p>
        </div>
        <div className="flex flex-col sm:items-end gap-1">
          <CurrencyToggle currency={currency} onChange={setCurrency} size="sm" />
          <p className="text-[10px] font-mono text-white/40">
            1 USD ≈ ₹{rate.toFixed(2)} · {isLiveRate ? 'Live' : 'Est.'}
            {currency === 'USD' ? ' · Billed in INR' : ''}
          </p>
        </div>
      </div>

      {/* Current Status Card */}
      <div className="glass-lime rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center shrink-0 lime-glow-sm">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-[#C6FF00]">Current Plan</p>
            <h2 className="text-2xl font-display font-bold capitalize">
              GymSuite {gym.plan} •{' '}
              <span className="text-white/80">
                {formatPrice(currentPlanPrice)}/mo
              </span>
              <span className="ml-2 text-xs font-mono text-[#C6FF00]/80 font-normal">
                (≈ {formatConverted(currentPlanPrice)}/mo)
              </span>
            </h2>
            <p className="text-xs text-white/65 mt-1">
              Status: <strong className="uppercase text-white">{gym.status}</strong>
              {gym.status === 'trial' && ` • Trial ends ${formatDateDDMMYYYY(gym.trial_ends_at)} (${trialDaysLeft} days left)`}
              {gym.status === 'active' && gym.plan_ends_at && ` • Active till ${formatDateDDMMYYYY(gym.plan_ends_at)} (${activeDaysLeft} days left)`}
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-black/40 border border-white/10 px-5 py-3 text-center">
          <p className="text-[10px] uppercase tracking-wider text-white/50">Days Remaining</p>
          <p className="text-3xl font-display font-bold text-[#C6FF00]">
            {gym.status === 'trial' ? trialDaysLeft : gym.status === 'active' ? activeDaysLeft : 0}
          </p>
        </div>
      </div>

      {/* Upgrade / Renew Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(
          [
            {
              plan: 'basic' as SubscriptionPlan,
              price: 499,
              label: 'Basic Plan',
              perks: ['Up to 100 members', 'WhatsApp reminders', 'Check-in Desk kiosk', 'Member App & receipts'],
            },
            {
              plan: 'pro' as SubscriptionPlan,
              price: 999,
              label: 'Pro Plan',
              popular: true,
              perks: ['Unlimited members', 'Trainers & workout splits', 'Income & mode reports', 'Priority support'],
            },
          ]
        ).map((tier) => (
          <div
            key={tier.plan}
            className={`rounded-3xl p-6 flex flex-col gap-5 relative ${
              tier.popular ? 'glass-lime' : 'glass-card'
            }`}
          >
            {tier.popular && (
              <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-[#C6FF00] text-[#0A0A0A] text-[10px] font-bold uppercase">
                Most Popular
              </span>
            )}
            <div>
              <p className="text-sm font-semibold text-white/75">{tier.label}</p>
              <p className="text-4xl font-display font-bold mt-1">
                {formatPrice(tier.price)}
                <span className="text-sm text-white/50 font-normal"> / month</span>
              </p>
              <p className="text-xs font-mono text-[#C6FF00]/80 mt-1">
                ≈ {formatConverted(tier.price)} {currency === 'INR' ? 'USD' : 'INR'} / month
              </p>
            </div>
            <ul className="space-y-2 text-sm text-white/80 flex-1">
              {tier.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#C6FF00]" /> {perk}
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => handlePayClick(tier.plan)}
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm cursor-pointer"
              >
                Pay {formatINR(tier.price)}
                {currency === 'USD' ? ` (≈ ${formatPrice(tier.price)})` : ''}
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleIHavePaid(tier.plan)}
                disabled={submitting !== null}
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {submitting === tier.plan && <Loader2 className="w-4 h-4 animate-spin" />}
                I have paid
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Payment Requests History */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-bold text-lg">Your Payment Requests</h3>
        {paymentRequests.length === 0 ? (
          <p className="text-sm text-white/45">No payment requests submitted yet.</p>
        ) : (
          <div className="space-y-2.5">
            {paymentRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.07] px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold capitalize">
                    {req.plan} Plan —{' '}
                    <span className="font-mono text-[#C6FF00]">{formatPrice(req.amount)}</span>
                    <span className="ml-1.5 text-xs font-mono text-white/45 font-normal">
                      (≈ {formatConverted(req.amount)})
                    </span>
                  </p>
                  <p className="text-xs text-white/45">{formatDateDDMMYYYY(req.created_at)}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize border ${
                    req.status === 'approved'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : req.status === 'rejected'
                      ? 'bg-red-500/15 text-red-400 border-red-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {req.status === 'approved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
