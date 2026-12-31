import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  MessageCircle,
  ScanLine,
  BarChart3,
  Smartphone,
  Dumbbell,
  ArrowRight,
  Check,
  ChevronDown,
  Star,
  ShieldCheck,
  TrendingUp,
  Bell,
  CreditCard,
} from 'lucide-react';
import { BrandLogo } from './ui/BrandLogo';
import { CurrencyToggle } from './ui/CurrencyToggle';
import { InstallAppButton } from './ui/InstallAppButton';
import { useCurrency } from '../lib/currency';
import { SubscriptionPlan } from '../types';

interface LandingPageProps {
  onStartTrial: (plan?: SubscriptionPlan) => void;
  onLogin: (tab?: 'owner' | 'member') => void;
}

const FEATURES = [
  {
    icon: Users,
    title: 'Member Management',
    desc: 'Track photos, plans, start dates, trainers, and auto-calculated expiry dates in one sleek list.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Fee Reminders',
    desc: 'One tap sends a pre-filled WhatsApp reminder with member name, expiry date, and ₹ fee due.',
  },
  {
    icon: ScanLine,
    title: 'Check-in Desk Kiosk',
    desc: 'Full-screen keypad at reception. Green welcome screen with days left, red alert if expired.',
  },
  {
    icon: BarChart3,
    title: 'Income Reports',
    desc: 'Live 6-month revenue bars, UPI/Cash/Card breakdown, and new member growth trends.',
  },
  {
    icon: Smartphone,
    title: 'Member App (No Password)',
    desc: 'Members sign in with Gym Code + mobile number to view days left, workouts, and receipts.',
  },
  {
    icon: Dumbbell,
    title: 'Trainers & Workout Plans',
    desc: 'Manage trainers, see assigned clients, and customize 6-day Beginner, Fat Loss & Muscle splits.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Rajesh Verma',
    gym: 'Iron Pulse Fitness, Pune',
    quote:
      'Earlier I used Excel and lost ₹18,000+ every month in missed renewals. With GymSuite WhatsApp reminders, renewals happen automatically.',
    metric: '+32% renewals',
  },
  {
    name: 'Deepak Nair',
    gym: 'Apex Strength Studio, Bengaluru',
    quote:
      'The reception check-in keypad is a game changer. Members just punch their phone number — no awkward conversations about expired fees.',
    metric: '420+ members',
  },
  {
    name: 'Harpreet Gill',
    gym: 'Titan Gym, Chandigarh',
    quote:
      'My clients love checking their today’s workout and attendance calendar on their phones. Looks like we spent lakhs on a custom app!',
    metric: '100% paperless',
  },
];

const FAQS = [
  {
    q: 'Do I need to install anything from the Play Store?',
    a: 'No! GymSuite is an installable Progressive Web App (PWA). Tap "Install App" on Android Chrome or iPhone Safari and it opens full-screen right from your home screen.',
  },
  {
    q: 'How does the 14-day free trial work?',
    a: 'Sign up in 30 seconds — no credit card required. You get full access to members, WhatsApp reminders, check-in desk, receipts, and reports for 14 days.',
  },
  {
    q: 'Can my gym members log in without creating an account?',
    a: 'Yes! Share your unique 6-character Gym Code. Members simply open GymSuite → Member Login, enter your Gym Code and their registered mobile number.',
  },
  {
    q: 'Can I customize my gym membership plan prices?',
    a: 'Absolutely. Default plans are 1, 3, 6, and 12 months (₹1,000 / ₹2,700 / ₹5,000 / ₹9,000), and you can edit any price anytime in Settings.',
  },
  {
    q: 'Does WhatsApp fee reminder cost extra per message?',
    a: 'Zero extra charges! Reminders open directly in WhatsApp (wa.me/91...) with your personalized message ready to send with one tap.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartTrial, onLogin }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { currency, setCurrency, rate, isLiveRate, formatPrice, formatConverted } = useCurrency();

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white overflow-x-hidden">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <BrandLogo size="md" />
          <nav className="hidden md:flex items-center gap-7 text-sm text-white/65">
            <a href="#features" className="hover:text-[#C6FF00] transition">Features</a>
            <a href="#how-it-works" className="hover:text-[#C6FF00] transition">How it works</a>
            <a href="#pricing" className="hover:text-[#C6FF00] transition">Pricing</a>
            <a href="#faq" className="hover:text-[#C6FF00] transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <InstallAppButton compact />
            </div>
            <button
              onClick={() => onLogin('owner')}
              className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white/90 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              Login
            </button>
            <button
              onClick={() => onStartTrial('pro')}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] text-xs sm:text-sm font-bold lime-glow-sm transition cursor-pointer"
            >
              Free Trial
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-grid-pattern pt-12 sm:pt-20 pb-16 sm:pb-24">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[440px] rounded-full bg-[#C6FF00]/14 blur-[130px]" />
          <div className="absolute top-60 -right-40 w-[400px] h-[400px] rounded-full bg-emerald-500/8 blur-[120px]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-display font-bold tracking-tight leading-[1.05] max-w-4xl mx-auto"
          >
            Run Your Gym. <span className="text-[#C6FF00]">Not Your Paperwork.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-5 text-base sm:text-xl text-white/65 max-w-2xl mx-auto leading-relaxed"
          >
            Manage memberships, track attendance, automate payments, organize trainers, and monitor your gym's performance, all from one powerful platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 max-w-3xl mx-auto"
          >
            {[
              { icon: Users, label: 'Member Management' },
              { icon: CreditCard, label: 'Smart Billing' },
              { icon: ScanLine, label: 'Attendance Tracking' },
              { icon: Dumbbell, label: 'Trainer Management' },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.04] border border-white/10 text-xs sm:text-sm font-medium text-white/85"
              >
                <Icon className="w-3.5 h-3.5 text-[#C6FF00]" />
                {label}
              </span>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5"
          >
            <button
              onClick={() => onStartTrial('pro')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-base lime-glow transition cursor-pointer"
            >
              Start 14-Day Free Trial <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => onLogin('owner')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-white font-display font-semibold text-base transition cursor-pointer"
            >
              Login
            </button>
          </motion.div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/50">
            <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#C6FF00]" /> No credit card needed</span>
            <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#C6FF00]" /> Works on Android & iPhone</span>
            <button
              onClick={() => onLogin('member')}
              className="inline-flex items-center gap-1 text-[#C6FF00]/90 hover:text-[#C6FF00] underline underline-offset-4 cursor-pointer"
            >
              Member Login →
            </button>
          </div>

          <div className="sm:hidden mt-4 flex justify-center">
            <InstallAppButton />
          </div>

          {/* Animated Dashboard Preview Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-14 max-w-5xl mx-auto"
          >
            <div className="glass-card-strong rounded-3xl p-2 sm:p-3 border border-white/12 shadow-[0_30px_100px_rgba(0,0,0,0.85)] relative">
              <div className="rounded-2xl bg-[#0D0D0D] border border-white/[0.07] p-4 sm:p-6 text-left">
                {/* Mockup topbar */}
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="ml-2 text-xs font-mono text-white/50 hidden sm:inline">
                      IRON PULSE FITNESS • CODE: <strong className="text-[#C6FF00]">IPF94K</strong>
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] border border-[#C6FF00]/25">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C6FF00] animate-pulse" /> Live Gym Desk
                  </div>
                </div>

                {/* Mockup KPI row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                  {[
                    { label: 'Active Members', val: '284', delta: '+18 this month', accent: 'text-white' },
                    { label: 'Fees Due Today', val: '7', delta: 'WhatsApp ready', accent: 'text-amber-300' },
                    { label: 'Expired Members', val: '12', delta: 'Follow up now', accent: 'text-red-400' },
                    { label: 'This Month Income', val: '₹1,84,500', delta: '+24% vs last mo', accent: 'text-[#C6FF00]' },
                  ].map((s, idx) => (
                    <motion.div
                      key={s.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + idx * 0.08 }}
                      className="rounded-2xl bg-white/[0.035] border border-white/[0.07] p-3.5 sm:p-4"
                    >
                      <p className="text-[11px] text-white/50 font-medium">{s.label}</p>
                      <p className={`text-xl sm:text-2xl font-display font-bold mt-1 ${s.accent}`}>{s.val}</p>
                      <p className="text-[10px] text-white/40 mt-1">{s.delta}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Mockup Chart + Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
                  <div className="lg:col-span-2 rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-[#C6FF00]" /> 6-Month Revenue
                      </span>
                      <span className="text-[11px] text-[#C6FF00] font-mono">₹8,92,400 Total</span>
                    </div>
                    <div className="h-32 sm:h-40 flex items-end justify-between gap-2 sm:gap-4 px-1">
                      {[
                        { m: 'Jul', h: 48 },
                        { m: 'Aug', h: 62 },
                        { m: 'Sep', h: 55 },
                        { m: 'Oct', h: 78 },
                        { m: 'Nov', h: 84 },
                        { m: 'Dec', h: 98 },
                      ].map((bar, i) => (
                        <div key={bar.m} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${bar.h}%` }}
                            transition={{ delay: 0.55 + i * 0.08, duration: 0.6, ease: 'easeOut' }}
                            className={`w-full rounded-t-xl ${
                              i === 5
                                ? 'bg-[#C6FF00] shadow-[0_0_24px_rgba(198,255,0,0.4)]'
                                : 'bg-white/15 hover:bg-white/25'
                            }`}
                          />
                          <span className="text-[10px] text-white/45 font-mono">{bar.m}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 space-y-3">
                    <span className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-amber-300" /> Expiring Soon
                    </span>
                    {[
                      { n: 'Rohan Deshmukh', d: '2 days left', amt: '₹1,000' },
                      { n: 'Ananya Verma', d: '5 days left', amt: '₹2,700' },
                      { n: 'Siddharth Rao', d: 'Due tomorrow', amt: '₹1,000' },
                    ].map((row) => (
                      <div key={row.n} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3 py-2.5 border border-white/[0.05]">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{row.n}</p>
                          <p className="text-[10px] text-amber-300">{row.d} • {row.amt}</p>
                        </div>
                        <span className="shrink-0 w-7 h-7 rounded-lg bg-[#25D366]/20 text-[#25D366] flex items-center justify-center">
                          <MessageCircle className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#C6FF00]">Everything You Need</p>
          <h2 className="mt-3 text-3xl sm:text-5xl font-display font-bold tracking-tight">
            Built for how modern gyms <span className="text-[#C6FF00]">actually work</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-white/60">
            No complicated ERP software. Simple, mobile-first tools your front desk learns in 2 minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card rounded-3xl p-6 hover:border-[#C6FF00]/35 transition group"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] flex items-center justify-center group-hover:scale-105 transition">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="mt-5 font-display font-bold text-xl text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-white/60 leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-24 border-y border-white/[0.06] bg-white/[0.015]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-12 sm:mb-16">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#C6FF00]">How It Works</p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-display font-bold tracking-tight">
              Live in <span className="text-[#C6FF00]">3 simple steps</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Create your gym account',
                desc: 'Enter your gym name, city, and phone. You instantly get a unique 6-character Gym Code and 14-day free trial.',
              },
              {
                num: '02',
                title: 'Add members & set prices',
                desc: 'Add members with photos, assign trainers and workout plans, and customize your membership prices.',
              },
              {
                num: '03',
                title: 'Collect fees on autopilot',
                desc: 'Send WhatsApp fee reminders, issue instant digital receipts, and switch on the reception check-in kiosk.',
              },
            ].map((s, idx) => (
              <div key={s.num} className="glass-card rounded-3xl p-7 relative overflow-hidden">
                <span className="font-display font-bold text-6xl text-[#C6FF00]/12 absolute top-4 right-5 select-none">
                  {s.num}
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-display font-bold flex items-center justify-center">
                  {idx + 1}
                </div>
                <h3 className="mt-5 font-display font-bold text-xl">{s.title}</h3>
                <p className="mt-2 text-sm text-white/60 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 sm:py-24 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-xl mx-auto mb-12 sm:mb-16">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#C6FF00]">Simple Pricing</p>
          <h2 className="mt-3 text-3xl sm:text-5xl font-display font-bold tracking-tight">
            Pays for itself with <span className="text-[#C6FF00]">1 renewal</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-white/60">
            Start free for 14 days. Upgrade anytime via UPI, Razorpay, or Card.
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            <CurrencyToggle currency={currency} onChange={setCurrency} />
            <p className="text-[11px] font-mono text-white/40">
              1 USD ≈ ₹{rate.toFixed(2)} · {isLiveRate ? 'Live exchange rate' : 'Estimated rate'}
              {currency === 'USD' ? ' · Billed in INR' : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Basic */}
          <div className="glass-card rounded-3xl p-7 sm:p-8 flex flex-col">
            <p className="text-sm font-semibold text-white/70">Basic Plan</p>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-5xl font-display font-bold">{formatPrice(499)}</span>
              <span className="text-white/50 text-sm">/ month</span>
            </div>
            <p className="mt-1 text-xs font-mono text-[#C6FF00]/80">
              ≈ {formatConverted(499)} {currency === 'INR' ? 'USD' : 'INR'} / month
            </p>
            <p className="mt-2 text-sm text-white/55">Perfect for growing neighbourhood gyms.</p>
            <ul className="mt-7 space-y-3 text-sm text-white/80 flex-1">
              {[
                'Up to 100 active members',
                'WhatsApp fee reminders',
                'Digital receipts (Print & WhatsApp)',
                'Full-screen Check-in Desk kiosk',
                'Member App with Gym Code login',
                'Custom plan pricing (1/3/6/12 mo)',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#C6FF00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => onStartTrial('basic')}
              className="mt-8 w-full py-3.5 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/15 text-white font-display font-bold transition cursor-pointer"
            >
              Start 14-Day Free Trial
            </button>
          </div>

          {/* Pro */}
          <div className="glass-lime rounded-3xl p-7 sm:p-8 flex flex-col relative lime-glow">
            <span className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full bg-[#C6FF00] text-[#0A0A0A] text-xs font-display font-bold uppercase tracking-wider">
              Most Popular
            </span>
            <p className="text-sm font-semibold text-[#C6FF00]">Pro Plan</p>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-5xl font-display font-bold">{formatPrice(999)}</span>
              <span className="text-white/60 text-sm">/ month</span>
            </div>
            <p className="mt-1 text-xs font-mono text-[#C6FF00]/80">
              ≈ {formatConverted(999)} {currency === 'INR' ? 'USD' : 'INR'} / month
            </p>
            <p className="mt-2 text-sm text-white/70">Everything unlimited for serious gym owners.</p>
            <ul className="mt-7 space-y-3 text-sm text-white/90 flex-1">
              {[
                'Unlimited members & check-ins',
                'Unlimited trainers & client mapping',
                'Editable 6-day workout plan templates',
                'Income & payment-mode analytics reports',
                'WhatsApp reminders & branded receipts',
                'Priority support & GymSuite PWA app',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#C6FF00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => onStartTrial('pro')}
              className="mt-8 w-full py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold transition cursor-pointer"
            >
              Start 14-Day Free Trial
            </button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 border-t border-white/[0.06]">
        <div className="text-center max-w-xl mx-auto mb-12">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#C6FF00]">Loved by Gym Owners Worldwide</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-display font-bold">
            Trusted by gym owners who value their time
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="glass-card rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-1 text-[#C6FF00]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] border border-[#C6FF00]/20">
                    {t.metric}
                  </span>
                </div>
                <p className="text-sm text-white/80 leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="pt-4 border-t border-white/[0.08]">
                <p className="font-display font-bold text-white">{t.name}</p>
                <p className="text-xs text-white/50">{t.gym}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 sm:py-24 max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#C6FF00]">FAQ</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-display font-bold">Quick answers</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="glass-card rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="font-semibold text-sm sm:text-base text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#C6FF00] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-4 text-sm text-white/60 leading-relaxed">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <BrandLogo size="md" showBadge />
            <p className="text-xs text-white/45 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C6FF00]" />
              Built for Gym Owners Worldwide • Secure Cloud SaaS
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-white/55">
            <button onClick={() => onStartTrial('pro')} className="hover:text-[#C6FF00] transition cursor-pointer">
              Start Trial
            </button>
            <button onClick={() => onLogin('owner')} className="hover:text-[#C6FF00] transition cursor-pointer">
              Owner Login
            </button>
            <button onClick={() => onLogin('member')} className="hover:text-[#C6FF00] transition cursor-pointer">
              Member Portal
            </button>
            <InstallAppButton compact />
          </div>
        </div>
        <p className="text-center text-[11px] text-white/30 mt-8">
          © {new Date().getFullYear()} GymSuite. All rights reserved.
        </p>
      </footer>
    </div>
  );
};
