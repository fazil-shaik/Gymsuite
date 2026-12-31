import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  KeyRound,
  Loader2,
  Check,
  Smartphone,
  Shield,
} from 'lucide-react';
import { BrandLogo } from './ui/BrandLogo';
import { CurrencyToggle } from './ui/CurrencyToggle';
import { useToast } from './ui/Toast';
import { useCurrency } from '../lib/currency';
import { SUPER_ADMIN_EMAIL } from '../config';
import { supabase } from '../lib/supabase';
import {
  cleanIndianPhone,
  DEFAULT_PLAN_PRICES,
  DEFAULT_WORKOUT_TEMPLATES,
  generateGymCode,
} from '../lib/utils';
import { MemberPortalData, SubscriptionPlan } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  initialLoginTab?: 'owner' | 'member';
  initialPlan?: SubscriptionPlan;
  onBack: () => void;
  onAuthSuccess: () => void;
  onMemberLoginSuccess: (data: MemberPortalData, gymCode: string, phone: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode,
  initialLoginTab = 'owner',
  initialPlan = 'pro',
  onBack,
  onAuthSuccess,
  onMemberLoginSuccess,
}) => {
  const toast = useToast();
  const { currency, setCurrency, formatPrice, formatConverted } = useCurrency();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [loginTab, setLoginTab] = useState<'owner' | 'member'>(initialLoginTab);
  const [loading, setLoading] = useState(false);

  // Owner Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Member Login
  const [gymCode, setGymCode] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  // Owner Sign Up
  const [ownerName, setOwnerName] = useState('');
  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [plan, setPlan] = useState<SubscriptionPlan>(initialPlan);

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return toast.error('Supabase is not configured.');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
      });
      if (error) throw error;
      toast.success('Welcome back to GymSuite!');
      onAuthSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return toast.error('Supabase is not configured.');
    const cleaned = cleanIndianPhone(memberPhone);
    if (!gymCode.trim()) return toast.error('Please enter your 6-character Gym Code.');
    if (cleaned.length < 10) return toast.error('Please enter a valid 10-digit mobile number.');

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('member_portal', {
        p_gym_code: gymCode.trim().toUpperCase(),
        p_phone: cleaned,
      });
      if (error) throw error;
      const result = data as (MemberPortalData & { error?: string }) | null;
      if (!result || result.error) {
        throw new Error(result?.error || 'Member not found. Check your Gym Code and phone number.');
      }
      toast.success(`Welcome, ${result.member.name}! 💪`);
      onMemberLoginSuccess(result, gymCode.trim().toUpperCase(), cleaned);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch member details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return toast.error('Supabase is not configured.');
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = cleanIndianPhone(phone);

    if (!ownerName.trim() || !gymName.trim() || !city.trim()) {
      return toast.error('Please fill in owner name, gym name, and city.');
    }
    if (cleanPhone.length < 10) {
      return toast.error('Please enter a valid 10-digit Indian mobile number.');
    }
    if (password.length < 6) {
      return toast.error('Password must be at least 6 characters.');
    }

    setLoading(true);
    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { owner_name: ownerName.trim(), gym_name: gymName.trim() },
        },
      });
      if (signUpError) throw signUpError;

      const user = authData.user;
      if (!user) throw new Error('Account created, but no user returned.');

      // If email confirmation happened to be ON, session will be null
      if (!authData.session) {
        toast.info('Account created! Please check your email to verify your account before logging in.');
        setMode('login');
        setLoginEmail(cleanEmail);
        return;
      }

      // Create gym row unless super admin email
      if (!SUPER_ADMIN_EMAIL || cleanEmail !== SUPER_ADMIN_EMAIL.toLowerCase()) {
        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 14);

        let createdGym: { id: string } | null = null;
        let lastErr: Error | null = null;

        // Retry code generation on unlikely unique constraint collision
        for (let attempt = 0; attempt < 4; attempt++) {
          const code = generateGymCode();
          const { data: gymRow, error: gymErr } = await supabase
            .from('gyms')
            .insert({
              owner_id: user.id,
              owner_name: ownerName.trim(),
              gym_name: gymName.trim(),
              city: city.trim(),
              phone: cleanPhone,
              email: cleanEmail,
              plan,
              status: 'trial',
              trial_ends_at: trialEndsAt.toISOString(),
              gym_code: code,
              plan_prices: DEFAULT_PLAN_PRICES,
            })
            .select('id')
            .single();

          if (!gymErr && gymRow) {
            createdGym = gymRow;
            break;
          }
          lastErr = gymErr ? new Error(gymErr.message) : null;
          if (gymErr?.code !== '23505') break;
        }

        if (!createdGym) {
          throw lastErr || new Error('Could not create gym profile.');
        }

        // Seed 3 default workout plans on first login
        await supabase.from('workout_plans').insert(
          DEFAULT_WORKOUT_TEMPLATES.map((tpl) => ({
            gym_id: createdGym!.id,
            name: tpl.name,
            description: tpl.description,
            days: tpl.days,
          }))
        );
      }

      toast.success('GymSuite account created! Your 14-day free trial is live 🎉');
      onAuthSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign-up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern flex flex-col relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[360px] rounded-full bg-[#C6FF00]/12 blur-[120px]" />
      </div>

      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-white/65 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <BrandLogo size="md" />
        <div className="w-16" />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 pb-12 pt-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md glass-card-strong rounded-3xl p-6 sm:p-8 border border-white/12 shadow-2xl"
        >
          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/50 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                mode === 'login' ? 'bg-[#C6FF00] text-[#0A0A0A]' : 'text-white/60 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                mode === 'signup' ? 'bg-[#C6FF00] text-[#0A0A0A]' : 'text-white/60 hover:text-white'
              }`}
            >
              Start Free Trial
            </button>
          </div>

          {mode === 'login' ? (
            <div>
              {/* 2 Tabs: Gym Owner vs Member */}
              <div className="flex gap-2 mb-5">
                <button
                  type="button"
                  onClick={() => setLoginTab('owner')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    loginTab === 'owner'
                      ? 'bg-white/10 border-[#C6FF00]/50 text-[#C6FF00]'
                      : 'bg-white/[0.02] border-white/10 text-white/55 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> Gym Owner
                </button>
                <button
                  type="button"
                  onClick={() => setLoginTab('member')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    loginTab === 'member'
                      ? 'bg-white/10 border-[#C6FF00]/50 text-[#C6FF00]'
                      : 'bg-white/[0.02] border-white/10 text-white/55 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" /> Member
                </button>
              </div>

              {loginTab === 'owner' ? (
                <form onSubmit={handleOwnerLogin} className="space-y-4">
                  <div>
                    <h2 className="font-display font-bold text-2xl">Owner Login</h2>
                    <p className="text-xs text-white/55 mt-1">Sign in to manage your gym, members & fees.</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-white/60 font-medium block mb-1.5">Email Address</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="owner@mygym.in"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-white/60 font-medium block mb-1.5">Password</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30 transition"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold flex items-center justify-center gap-2 lime-glow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Signing in...' : 'Login to Dashboard'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleMemberLogin} className="space-y-4">
                  <div>
                    <h2 className="font-display font-bold text-2xl">Member Portal</h2>
                    <p className="text-xs text-white/55 mt-1">
                      Check days left, attendance, receipts & today’s workout — no password needed!
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-white/60 font-medium block mb-1.5">6-Character Gym Code</label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          maxLength={8}
                          value={gymCode}
                          onChange={(e) => setGymCode(e.target.value.toUpperCase())}
                          placeholder="e.g. IPF94K"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono uppercase tracking-widest text-[#C6FF00] placeholder:text-white/30 placeholder:tracking-normal transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-white/60 font-medium block mb-1.5">Registered Mobile Number</label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3.5 text-xs font-semibold text-white/55">+91</span>
                        <input
                          type="tel"
                          required
                          value={memberPhone}
                          onChange={(e) => setMemberPhone(e.target.value)}
                          placeholder="98765 43210"
                          className="w-full pl-12 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30 transition"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold flex items-center justify-center gap-2 lime-glow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Opening Member App...' : 'Open My Membership'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <h2 className="font-display font-bold text-2xl">Start 14-Day Free Trial</h2>
                <p className="text-xs text-white/55 mt-1">Instant access — no credit card required.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/60 font-medium block mb-1">Owner Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Rohit Sharma"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-white/60 font-medium block mb-1">Gym Name</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={gymName}
                      onChange={(e) => setGymName(e.target.value)}
                      placeholder="Iron Pulse Gym"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/60 font-medium block mb-1">City</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Pune"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-white/60 font-medium block mb-1">Phone (+91)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-white/60 font-medium block mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@yourgym.in"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-white/60 font-medium block mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/30"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs text-white/60 font-medium">Choose Plan (Free for 14 days)</label>
                  <CurrencyToggle currency={currency} onChange={setCurrency} size="sm" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['basic', 'pro'] as const).map((p) => {
                    const priceInr = p === 'basic' ? 499 : 999;
                    return (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setPlan(p)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer relative ${
                          plan === p
                            ? 'bg-[#C6FF00]/12 border-[#C6FF00] text-white'
                            : 'bg-black/40 border-white/10 text-white/65 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-sm capitalize">{p}</span>
                          {plan === p && <Check className="w-4 h-4 text-[#C6FF00]" />}
                        </div>
                        <p className="text-xs font-mono mt-0.5 text-[#C6FF00]">
                          {formatPrice(priceInr)}/mo
                        </p>
                        <p className="text-[10px] font-mono text-white/45">
                          ≈ {formatConverted(priceInr)}/mo
                        </p>
                        <p className="text-[10px] text-white/50 mt-0.5">
                          {p === 'basic' ? 'Up to 100 members' : 'Unlimited + Reports'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold flex items-center justify-center gap-2 lime-glow-sm transition cursor-pointer disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Creating your gym...' : 'Create My Gym Account'}
              </button>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
};
