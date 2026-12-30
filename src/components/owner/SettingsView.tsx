import React, { useState } from 'react';
import { Camera, Save, Sparkles, Trash2, Loader2, IndianRupee, Building2 } from 'lucide-react';
import { Gym, PlanPrices } from '../../types';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { supabase, uploadGymMedia } from '../../lib/supabase';
import { cleanIndianPhone, DEFAULT_PLAN_PRICES, MEMBERSHIP_PLANS } from '../../lib/utils';
import { clearDemoDataForGym, loadDemoDataForGym } from '../../lib/demoData';

interface SettingsViewProps {
  gym: Gym;
  demoCount: number;
  onRefresh: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ gym, demoCount, onRefresh }) => {
  const toast = useToast();
  const [gymName, setGymName] = useState(gym.gym_name);
  const [ownerName, setOwnerName] = useState(gym.owner_name);
  const [city, setCity] = useState(gym.city);
  const [phone, setPhone] = useState(gym.phone);
  const [logoPreview, setLogoPreview] = useState<string | null>(gym.logo_url);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [prices, setPrices] = useState<PlanPrices>({
    ...DEFAULT_PLAN_PRICES,
    ...(gym.plan_prices || {}),
  });

  const [saving, setSaving] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setLogoFile(f);
    setLogoPreview(URL.createObjectURL(f));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    try {
      let logoUrl = gym.logo_url;
      if (logoFile) {
        logoUrl = await uploadGymMedia(logoFile, `${gym.id}/logo`);
      }
      const { error } = await supabase
        .from('gyms')
        .update({
          gym_name: gymName.trim(),
          owner_name: ownerName.trim(),
          city: city.trim(),
          phone: cleanIndianPhone(phone),
          logo_url: logoUrl,
          plan_prices: prices,
        })
        .eq('id', gym.id);
      if (error) throw error;
      setLogoFile(null);
      toast.success('Gym settings saved!');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      const res = await loadDemoDataForGym(gym.id, prices);
      await onRefresh();
      toast.success(
        `Loaded ${res.membersAdded} demo members, ${res.paymentsAdded} payments & ${res.checkInsAdded} check-ins!`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load demo data.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleClearDemo = async () => {
    setClearingDemo(true);
    try {
      await clearDemoDataForGym(gym.id);
      setConfirmClear(false);
      await onRefresh();
      toast.success('All demo data cleared! Real records remain untouched.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to clear demo data.');
    } finally {
      setClearingDemo(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold">Settings</h1>
        <p className="text-xs sm:text-sm text-white/55 mt-0.5">
          Gym profile, logo, membership plan pricing & demo data
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Gym Profile */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#C6FF00]" /> Gym Profile & Logo
          </h3>

          <div className="flex items-center gap-4">
            <div className="w-18 h-18 rounded-2xl bg-white/[0.06] border border-dashed border-white/25 overflow-hidden flex items-center justify-center shrink-0">
              {logoPreview ? (
                <img src={logoPreview} alt="Gym Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="font-display font-bold text-xl text-[#C6FF00]">
                  {gymName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-semibold cursor-pointer transition">
                <Camera className="w-4 h-4 text-[#C6FF00]" /> Upload Gym Logo
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleLogoChange} className="hidden" />
              </label>
              <p className="text-[11px] text-white/45 mt-1">Appears on your dashboard, receipts & Member App</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Gym Name</label>
              <input
                type="text"
                required
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Owner Name</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Owner Phone (+91)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {/* Plan Prices */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-[#C6FF00]" /> Membership Plan Prices
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {MEMBERSHIP_PLANS.map((mp) => (
              <div key={mp.name}>
                <label className="text-xs text-white/60 font-medium block mb-1">{mp.name}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C6FF00] font-bold text-sm">₹</span>
                  <input
                    type="number"
                    min={0}
                    value={prices[mp.name]}
                    onChange={(e) => setPrices({ ...prices, [mp.name]: Number(e.target.value) })}
                    className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono font-bold text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold lime-glow-sm cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </form>

      {/* Demo Data Section */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4 border border-white/12">
        <div>
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C6FF00]" /> Demo Data Controls
          </h3>
          <p className="text-xs text-white/55 mt-1">
            Add 15 realistic Indian members (active, due soon & expired), 2 trainers, 6 months of payments, and check-ins. Clearing only removes rows flagged as <code className="font-mono text-[#C6FF00]">is_demo</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={loadingDemo}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {loadingDemo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loadingDemo ? 'Loading Demo Data...' : 'Load Demo Data'}
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={demoCount === 0}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-500/12 hover:bg-red-500/22 border border-red-500/30 text-red-400 font-bold text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" /> Clear Demo Data ({demoCount})
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear Demo Data?"
        message="This will remove only demo members, demo payments, and demo check-ins. Your real members and payments stay safe."
        confirmLabel="Clear Demo Data"
        loading={clearingDemo}
        onConfirm={handleClearDemo}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
};
