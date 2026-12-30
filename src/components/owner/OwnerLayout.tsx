import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  IndianRupee,
  ScanLine,
  UserCheck,
  Dumbbell,
  BarChart3,
  Crown,
  Settings,
  LogOut,
  Copy,
  Check,
  MoreHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gym, OwnerTab } from '../../types';
import { BrandLogo } from '../ui/BrandLogo';
import { InstallAppButton } from '../ui/InstallAppButton';
import { useToast } from '../ui/Toast';

interface OwnerLayoutProps {
  gym: Gym;
  activeTab: OwnerTab;
  onTabChange: (tab: OwnerTab) => void;
  onLogout: () => void;
  dueCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: OwnerTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: boolean }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'fees', label: 'Fees', icon: IndianRupee, badge: true },
  { id: 'checkin', label: 'Check-in', icon: ScanLine },
  { id: 'trainers', label: 'Trainers', icon: UserCheck },
  { id: 'workouts', label: 'Workouts', icon: Dumbbell },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'subscription', label: 'Subscription', icon: Crown },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const OwnerLayout: React.FC<OwnerLayoutProps> = ({
  gym,
  activeTab,
  onTabChange,
  onLogout,
  dueCount,
  children,
}) => {
  const toast = useToast();
  const [copiedCode, setCopiedCode] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const copyGymCode = async () => {
    try {
      await navigator.clipboard.writeText(gym.gym_code);
      setCopiedCode(true);
      toast.success(`Gym Code ${gym.gym_code} copied! Share with members.`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.info(`Gym Code: ${gym.gym_code}`);
    }
  };

  // Full-screen kiosk mode for Check-in Desk
  if (activeTab === 'checkin') {
    return <div className="min-h-screen bg-[#0A0A0A] text-white">{children}</div>;
  }

  const mobilePrimary = NAV_ITEMS.slice(0, 4);
  const mobileMore = NAV_ITEMS.slice(4);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 bg-[#0D0D0D] border-r border-white/[0.07] sticky top-0 h-screen">
        <div className="p-5 border-b border-white/[0.07] space-y-4">
          <BrandLogo size="md" />
          <div className="rounded-2xl bg-white/[0.035] border border-white/[0.08] p-3 flex items-center gap-3">
            {gym.logo_url ? (
              <img
                src={gym.logo_url}
                alt={gym.gym_name}
                className="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] border border-[#C6FF00]/30 flex items-center justify-center font-display font-bold shrink-0">
                {gym.gym_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-display font-bold truncate">{gym.gym_name}</p>
              <button
                onClick={copyGymCode}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#C6FF00] hover:underline cursor-pointer"
                title="Copy Gym Code for Members"
              >
                Code: {gym.gym_code}
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#C6FF00] text-[#0A0A0A] font-bold lime-glow-sm'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && dueCount > 0 && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      active ? 'bg-[#0A0A0A] text-[#C6FF00]' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.07] space-y-2.5">
          <InstallAppButton className="w-full" />
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-white/60 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/[0.07] px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {gym.logo_url ? (
            <img src={gym.logo_url} alt={gym.gym_name} className="w-9 h-9 rounded-xl object-cover border border-white/10 shrink-0" />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center font-display font-bold text-sm shrink-0">
              {gym.gym_name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-display font-bold truncate leading-tight">{gym.gym_name}</p>
            <button onClick={copyGymCode} className="inline-flex items-center gap-1 text-[10px] font-mono text-[#C6FF00]">
              {gym.gym_code} {copiedCode ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <InstallAppButton compact />
          <button
            onClick={() => onTabChange('settings')}
            className="p-2 rounded-xl bg-white/[0.06] text-white/75"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-xl border-t border-white/[0.08] px-2 pt-2 pb-safe">
        <div className="grid grid-cols-5 gap-1">
          {mobilePrimary.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition ${
                  active ? 'text-[#C6FF00]' : 'text-white/55'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
                {item.badge && dueCount > 0 && (
                  <span className="absolute top-0.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#0A0A0A] text-[9px] font-bold flex items-center justify-center">
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition ${
              mobileMore.some((m) => m.id === activeTab) ? 'text-[#C6FF00]' : 'text-white/55'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-semibold">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full glass-card-strong rounded-t-3xl p-5 pb-8 border-t border-white/15 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg">More Tools</h3>
                <button
                  onClick={() => setMoreOpen(false)}
                  className="p-2 rounded-xl bg-white/8 text-white/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {mobileMore.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onTabChange(item.id);
                        setMoreOpen(false);
                      }}
                      className={`flex flex-col items-center gap-2 py-4 px-2 rounded-2xl border transition ${
                        active
                          ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00] font-bold'
                          : 'bg-white/[0.04] border-white/10 text-white/80'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-xs font-semibold">{item.label}</span>
                    </button>
                  );
                })}
                <button
                  onClick={() => {
                    setMoreOpen(false);
                    onLogout();
                  }}
                  className="flex flex-col items-center gap-2 py-4 px-2 rounded-2xl border bg-red-500/10 border-red-500/25 text-red-400"
                >
                  <LogOut className="w-5 h-5" />
                  <span className="text-xs font-semibold">Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
