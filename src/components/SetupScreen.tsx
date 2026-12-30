import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Copy,
  Check,
  Database,
  RefreshCw,
  Terminal,
  Sparkles,
  AlertTriangle,
  KeyRound,
  ArrowRight,
} from 'lucide-react';
import { BrandLogo } from './ui/BrandLogo';
import { SUPABASE_SETUP_SQL } from '../lib/sql';
import { SchemaCheckResult } from '../lib/supabase';

interface SetupScreenProps {
  status: Extract<SchemaCheckResult, { ok: false }>;
  onRetry: () => Promise<void>;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ status, onRetry }) => {
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SUPABASE_SETUP_SQL;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleRetry = async () => {
    setChecking(true);
    await onRetry();
    setChecking(false);
  };

  const needsKeys = status.reason === 'not_configured';

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[360px] rounded-full bg-[#C6FF00]/12 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="flex items-center justify-between">
          <BrandLogo size="lg" showBadge />
          <span className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Database className="w-3.5 h-3.5" /> Database Setup
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight">
            Connect your <span className="text-[#C6FF00]">database</span>
          </h1>
          <p className="text-white/65 text-base sm:text-lg max-w-2xl">
            {status.message} Run the one-time SQL script below in Supabase to create all tables, Row Level Security rules, Member Portal RPC, and the <code className="text-[#C6FF00] font-mono text-sm">gym-media</code> Storage bucket.
          </p>
        </motion.div>

        {needsKeys && (
          <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 sm:p-5 flex items-start gap-3">
            <KeyRound className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-100/90 space-y-1">
              <p className="font-semibold">Step 0 — Configure Environment Variables</p>
              <p className="text-xs text-amber-100/75 leading-relaxed">
                Copy <code className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[#C6FF00]">.env.example</code> to <code className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[#C6FF00]">.env</code> and set <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> from Supabase Dashboard → Settings → API. Never place a <code className="font-mono">service_role</code> or secret key in <code className="font-mono">.env</code> variables prefixed with <code className="font-mono">VITE_</code>.
              </p>
            </div>
          </div>
        )}

        {status.reason === 'error' && (
          <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-200">
              <p className="font-semibold">Connection message</p>
              <p className="text-xs text-red-200/80 mt-0.5">{status.message}</p>
            </div>
          </div>
        )}

        {/* 3 Simple Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: 'Open Supabase',
              desc: 'Go to your Supabase project dashboard and click "SQL Editor" in the left menu.',
            },
            {
              step: '02',
              title: 'Paste & Run SQL',
              desc: 'Click "Copy SQL" below, paste into a new query, and hit the green Run button.',
            },
            {
              step: '03',
              title: 'Launch GymSuite',
              desc: 'Come back here and click "I\'ve run it — Check again" to start instantly.',
            },
          ].map((item) => (
            <div key={item.step} className="glass-card rounded-2xl p-5 space-y-2">
              <span className="font-mono text-xs font-bold text-[#C6FF00] bg-[#C6FF00]/12 px-2.5 py-1 rounded-lg border border-[#C6FF00]/25">
                STEP {item.step}
              </span>
              <h3 className="font-display font-bold text-lg text-white pt-1">{item.title}</h3>
              <p className="text-xs text-white/60 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* SQL Code Box */}
        <div className="glass-card-strong rounded-3xl overflow-hidden border border-white/12">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-white/[0.03] border-b border-white/10">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-mono text-white/75">
              <Terminal className="w-4 h-4 text-[#C6FF00]" />
              <span>supabase-setup.sql</span>
              <span className="hidden sm:inline text-white/35">• Safe to run multiple times</span>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-bold text-xs sm:text-sm transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'SQL Copied!' : 'Copy SQL'}
            </button>
          </div>
          <pre className="p-4 sm:p-5 text-[11px] sm:text-xs font-mono text-white/80 overflow-x-auto max-h-[380px] overflow-y-auto leading-relaxed bg-[#070707]">
            <code>{SUPABASE_SETUP_SQL}</code>
          </pre>
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2 text-xs text-white/50">
            <Sparkles className="w-4 h-4 text-[#C6FF00]" />
            <span>
              After running the SQL, click the button to verify all tables and security policies.
            </span>
          </div>
          <button
            onClick={handleRetry}
            disabled={checking}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm sm:text-base lime-glow transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Checking Database...' : "I've run it — Check again"}
            {!checking && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
