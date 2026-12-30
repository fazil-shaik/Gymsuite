import React, { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  Camera,
  Phone,
  Calendar,
  Dumbbell,
  UserCheck,
  MessageCircle,
  Edit3,
  Trash2,
  Loader2,
  Receipt,
  CheckCircle2,
} from 'lucide-react';
import { Attendance, Gym, Member, Payment, PaymentMode, ReceiptData, Trainer, WorkoutPlan } from '../../types';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ReceiptModal } from '../ui/ReceiptModal';
import { useToast } from '../ui/Toast';
import { supabase, uploadGymMedia } from '../../lib/supabase';
import {
  addMonthsISO,
  buildReminderMessage,
  buildWhatsAppURL,
  cleanIndianPhone,
  DEFAULT_PLAN_PRICES,
  formatDateDDMMYYYY,
  formatINR,
  formatIndianPhone,
  formatTime12h,
  generateReceiptNo,
  getDaysLeft,
  getInitials,
  getMemberStatus,
  MEMBERSHIP_PLANS,
  todayISO,
} from '../../lib/utils';

interface MembersViewProps {
  gym: Gym;
  members: Member[];
  trainers: Trainer[];
  workoutPlans: WorkoutPlan[];
  payments: Payment[];
  attendance: Attendance[];
  onRefresh: () => Promise<void>;
}

type FilterKind = 'all' | 'active' | 'due_soon' | 'expired';

export const MembersView: React.FC<MembersViewProps> = ({
  gym,
  members,
  trainers,
  workoutPlans,
  payments,
  attendance,
  onRefresh,
}) => {
  const toast = useToast();
  const prices = { ...DEFAULT_PLAN_PRICES, ...(gym.plan_prices || {}) };

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKind>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [profileMember, setProfileMember] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('Male');
  const [age, setAge] = useState('');
  const [plan, setPlan] = useState('1 Month');
  const [fee, setFee] = useState(String(prices['1 Month']));
  const [startDate, setStartDate] = useState(todayISO());
  const [feePaidNow, setFeePaidNow] = useState<'yes' | 'no'>('yes');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [trainerId, setTrainerId] = useState('');
  const [workoutPlanId, setWorkoutPlanId] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const trainerMap = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);
  const workoutMap = useMemo(() => new Map(workoutPlans.map((w) => [w.id, w])), [workoutPlans]);

  const counts = useMemo(() => {
    let active = 0;
    let dueSoon = 0;
    let expired = 0;
    members.forEach((m) => {
      const st = getMemberStatus(m.expiry_date);
      if (st === 'active') active += 1;
      else if (st === 'due_soon') dueSoon += 1;
      else expired += 1;
    });
    return { all: members.length, active, dueSoon, expired };
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filter !== 'all' && getMemberStatus(m.expiry_date) !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.plan.toLowerCase().includes(q)
      );
    });
  }, [members, filter, search]);

  const calculatedExpiry = useMemo(() => addMonthsISO(startDate, plan), [startDate, plan]);

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setPhone('');
    setGender('Male');
    setAge('');
    setPlan('1 Month');
    setFee(String(prices['1 Month']));
    setStartDate(todayISO());
    setFeePaidNow('yes');
    setPaymentMode('UPI');
    setTrainerId(trainers[0]?.id || '');
    setWorkoutPlanId(workoutPlans[0]?.id || '');
    setPhotoFile(null);
    setPhotoPreview(null);
    setFormOpen(true);
  };

  const openEditModal = (m: Member) => {
    setEditingMember(m);
    setName(m.name);
    setPhone(m.phone);
    setGender(m.gender || 'Male');
    setAge(m.age ? String(m.age) : '');
    setPlan(m.plan);
    setFee(String(m.fee));
    setStartDate(m.start_date);
    setTrainerId(m.trainer_id || '');
    setWorkoutPlanId(m.workout_plan_id || '');
    setPhotoFile(null);
    setPhotoPreview(m.photo_url);
    setFormOpen(true);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoFile(f);
    setPhotoPreview(URL.createObjectURL(f));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanPhone = cleanIndianPhone(phone);
    if (!name.trim()) return toast.error('Please enter member name.');
    if (cleanPhone.length < 10) return toast.error('Please enter a valid 10-digit mobile number.');

    setSaving(true);
    try {
      let photoUrl = editingMember?.photo_url || null;
      if (photoFile) {
        photoUrl = await uploadGymMedia(photoFile, `${gym.id}/members`);
      }

      const payload = {
        gym_id: gym.id,
        name: name.trim(),
        phone: cleanPhone,
        gender,
        age: age ? Number(age) : null,
        plan,
        fee: Number(fee) || 0,
        start_date: startDate,
        expiry_date: calculatedExpiry,
        trainer_id: trainerId || null,
        workout_plan_id: workoutPlanId || null,
        photo_url: photoUrl,
      };

      if (editingMember) {
        const { error } = await supabase.from('members').update(payload).eq('id', editingMember.id);
        if (error) throw error;
        toast.success(`${payload.name} updated!`);
        if (profileMember?.id === editingMember.id) {
          setProfileMember({ ...editingMember, ...payload });
        }
      } else {
        const { data: created, error } = await supabase
          .from('members')
          .insert({ ...payload, is_demo: false })
          .select('*')
          .single();
        if (error) throw error;

        if (feePaidNow === 'yes' && created) {
          const receiptNo = generateReceiptNo();
          const paidAt = new Date().toISOString();
          const { error: pErr } = await supabase.from('payments').insert({
            gym_id: gym.id,
            member_id: created.id,
            receipt_no: receiptNo,
            plan: payload.plan,
            amount: payload.fee,
            mode: paymentMode,
            paid_at: paidAt,
            valid_till: calculatedExpiry,
            is_demo: false,
          });
          if (pErr) throw pErr;

          setReceipt({
            gymName: gym.gym_name,
            gymCity: gym.city,
            gymPhone: gym.phone,
            gymLogoUrl: gym.logo_url,
            receiptNo,
            memberName: created.name,
            memberPhone: created.phone,
            plan: payload.plan,
            amount: payload.fee,
            mode: paymentMode,
            paidAt,
            validTill: calculatedExpiry,
          });
        }
        toast.success(`${payload.name} added to ${gym.gym_name}!`);
      }

      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('members').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success(`${deleteTarget.name} removed.`);
      if (profileMember?.id === deleteTarget.id) setProfileMember(null);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete member.');
    } finally {
      setDeleting(false);
    }
  };

  const renderStatusBadge = (expiryDate: string) => {
    const st = getMemberStatus(expiryDate);
    const left = getDaysLeft(expiryDate);
    if (st === 'expired') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/15 text-red-400 border border-red-500/30 whitespace-nowrap">
          Expired {Math.abs(left)}d ago
        </span>
      );
    }
    if (st === 'due_soon') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
          {left === 0 ? 'Due Today' : `${left}d left`}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
        Active • {left}d
      </span>
    );
  };

  const profilePayments = profileMember
    ? payments
        .filter((p) => p.member_id === profileMember.id)
        .sort((a, b) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime())
    : [];

  const profileAttendance = profileMember
    ? attendance
        .filter((a) => a.member_id === profileMember.id)
        .sort((a, b) => new Date(b.checked_in_at).getTime() - new Date(a.checked_in_at).getTime())
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Members</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">
            Manage gym members, photos, plans & membership status
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm lime-glow-sm transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone or plan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 focus:border-[#C6FF00] outline-none text-sm text-white placeholder:text-white/35"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'due_soon', label: `Due Soon (${counts.dueSoon})` },
              { id: 'expired', label: `Expired (${counts.expired})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00] font-bold'
                  : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-lg text-white/80">No members found</p>
          <p className="text-sm text-white/45">
            {members.length === 0
              ? 'Add your first member or load demo data from Dashboard/Settings.'
              : 'Try clearing your search or switching the filter.'}
          </p>
          {members.length === 0 && (
            <button
              onClick={openAddModal}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add First Member
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-white/45 bg-white/[0.02]">
                    <th className="py-3.5 px-5">Member</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4">Plan & Fee</th>
                    <th className="py-3.5 px-4">Expiry</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => setProfileMember(m)}
                      className="hover:bg-white/[0.035] transition cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {m.photo_url ? (
                            <img src={m.photo_url} alt={m.name} className="w-10 h-10 rounded-xl object-cover border border-white/10" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/12 text-[#C6FF00] font-display font-bold text-xs flex items-center justify-center">
                              {getInitials(m.name)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-white">{m.name}</p>
                            <p className="text-[11px] text-white/45">
                              {m.gender}{m.age ? ` • ${m.age} yrs` : ''}
                              {m.is_demo && <span className="ml-1.5 text-[#C6FF00]/70">DEMO</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-white/75 font-mono text-xs">{formatIndianPhone(m.phone)}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{m.plan}</p>
                        <p className="text-xs text-[#C6FF00] font-mono">{formatINR(m.fee)}</p>
                      </td>
                      <td className="py-3.5 px-4 text-white/75 text-xs font-mono">{formatDateDDMMYYYY(m.expiry_date)}</td>
                      <td className="py-3.5 px-4">{renderStatusBadge(m.expiry_date)}</td>
                      <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={buildWhatsAppURL(
                              m.phone,
                              buildReminderMessage({
                                name: m.name,
                                plan: m.plan,
                                gymName: gym.gym_name,
                                expiryDate: m.expiry_date,
                                amount: m.fee,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#25D366] transition"
                            title="WhatsApp Reminder"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => openEditModal(m)}
                            className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-white/80 transition cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(m)}
                            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden grid grid-cols-1 gap-3">
            {filtered.map((m) => (
              <div
                key={m.id}
                onClick={() => setProfileMember(m)}
                className="glass-card rounded-2xl p-4 space-y-3 active:scale-[0.99] transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {m.photo_url ? (
                      <img src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#C6FF00]/12 text-[#C6FF00] font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {getInitials(m.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-display font-bold text-white truncate">{m.name}</p>
                      <p className="text-xs text-white/50 font-mono">{formatIndianPhone(m.phone)}</p>
                    </div>
                  </div>
                  {renderStatusBadge(m.expiry_date)}
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.07]">
                  <span className="text-white/70">
                    {m.plan} • <strong className="text-[#C6FF00]">{formatINR(m.fee)}</strong>
                  </span>
                  <span className="text-white/50">Exp: {formatDateDDMMYYYY(m.expiry_date)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? 'Edit Member' : 'Add New Member'}
        subtitle={editingMember ? `Updating ${editingMember.name}` : 'Expiry date is calculated automatically'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Photo Upload */}
          <div className="flex items-center gap-4">
            <div className="relative w-18 h-18 rounded-2xl bg-white/[0.06] border border-dashed border-white/25 overflow-hidden flex items-center justify-center shrink-0">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-6 h-6 text-white/40" />
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-semibold cursor-pointer transition">
                <Camera className="w-4 h-4 text-[#C6FF00]" />
                {photoPreview ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handlePhotoSelect} className="hidden" />
              </label>
              <p className="text-[11px] text-white/45 mt-1">Stored securely in Supabase Storage (max 5 MB)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Mobile Number (+91) *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e0e0e] border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Age</label>
              <input
                type="number"
                min={10}
                max={95}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Membership Plan</label>
              <select
                value={plan}
                onChange={(e) => {
                  const p = e.target.value;
                  setPlan(p);
                  setFee(String(prices[p] ?? 1000));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e0e0e] border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              >
                {MEMBERSHIP_PLANS.map((mp) => (
                  <option key={mp.name} value={mp.name}>
                    {mp.name} — {formatINR(prices[mp.name])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Fee Amount (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono text-[#C6FF00]"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Start Date (past dates allowed)</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Auto-Calculated Expiry Date</label>
              <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#C6FF00]/10 border border-[#C6FF00]/30 text-sm font-mono font-bold text-[#C6FF00]">
                {formatDateDDMMYYYY(calculatedExpiry)}
              </div>
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Assign Trainer</label>
              <select
                value={trainerId}
                onChange={(e) => setTrainerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e0e0e] border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              >
                <option value="">No trainer assigned</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.speciality})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Assign Workout Plan</label>
              <select
                value={workoutPlanId}
                onChange={(e) => setWorkoutPlanId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e0e0e] border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              >
                <option value="">No workout plan</option>
                {workoutPlans.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!editingMember && (
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white/80">Fee paid now?</span>
                <div className="flex gap-2">
                  {(['yes', 'no'] as const).map((opt) => (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setFeePaidNow(opt)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer ${
                        feePaidNow === opt
                          ? 'bg-[#C6FF00] text-[#0A0A0A]'
                          : 'bg-white/[0.06] text-white/60'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              {feePaidNow === 'yes' && (
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Cash', 'Card'] as PaymentMode[]).map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setPaymentMode(m)}
                      className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        paymentMode === m
                          ? 'bg-[#C6FF00]/15 border-[#C6FF00] text-[#C6FF00]'
                          : 'bg-black/40 border-white/10 text-white/60'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="flex-1 py-3 rounded-xl bg-white/8 hover:bg-white/14 font-semibold text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving...' : editingMember ? 'Save Changes' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Profile Modal */}
      <Modal
        open={Boolean(profileMember)}
        onClose={() => setProfileMember(null)}
        title="Member Profile"
        size="lg"
      >
        {profileMember && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div className="flex items-center gap-4">
                {profileMember.photo_url ? (
                  <img
                    src={profileMember.photo_url}
                    alt={profileMember.name}
                    className="w-18 h-18 rounded-2xl object-cover border border-white/15"
                  />
                ) : (
                  <div className="w-18 h-18 rounded-2xl bg-[#C6FF00]/15 text-[#C6FF00] border border-[#C6FF00]/30 font-display font-bold text-2xl flex items-center justify-center">
                    {getInitials(profileMember.name)}
                  </div>
                )}
                <div>
                  <h3 className="text-2xl font-display font-bold">{profileMember.name}</h3>
                  <p className="text-sm text-white/60 flex items-center gap-1.5 mt-0.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-[#C6FF00]" /> {formatIndianPhone(profileMember.phone)}
                  </p>
                  <div className="mt-2">{renderStatusBadge(profileMember.expiry_date)}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildWhatsAppURL(
                    profileMember.phone,
                    buildReminderMessage({
                      name: profileMember.name,
                      plan: profileMember.plan,
                      gymName: gym.gym_name,
                      expiryDate: profileMember.expiry_date,
                      amount: profileMember.fee,
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] text-[#0A0A0A] text-xs font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
                <button
                  onClick={() => {
                    const m = profileMember;
                    openEditModal(m);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(profileMember)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-white/[0.04] p-3.5 border border-white/[0.07]">
                <p className="text-white/45">Plan</p>
                <p className="font-bold text-white mt-1">{profileMember.plan}</p>
                <p className="text-[#C6FF00] font-mono">{formatINR(profileMember.fee)}</p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-3.5 border border-white/[0.07]">
                <p className="text-white/45 flex items-center gap-1"><Calendar className="w-3 h-3" /> Validity</p>
                <p className="font-mono text-white mt-1">{formatDateDDMMYYYY(profileMember.start_date)}</p>
                <p className="font-mono text-white/60">→ {formatDateDDMMYYYY(profileMember.expiry_date)}</p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-3.5 border border-white/[0.07]">
                <p className="text-white/45 flex items-center gap-1"><UserCheck className="w-3 h-3" /> Trainer</p>
                <p className="font-semibold text-white mt-1 truncate">
                  {profileMember.trainer_id ? trainerMap.get(profileMember.trainer_id)?.name || '—' : 'Not assigned'}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-3.5 border border-white/[0.07]">
                <p className="text-white/45 flex items-center gap-1"><Dumbbell className="w-3 h-3" /> Workout</p>
                <p className="font-semibold text-white mt-1 truncate">
                  {profileMember.workout_plan_id ? workoutMap.get(profileMember.workout_plan_id)?.name || '—' : 'Not assigned'}
                </p>
              </div>
            </div>

            {/* Payment History */}
            <div className="space-y-2.5">
              <h4 className="font-display font-bold text-sm flex items-center gap-2 text-white/90">
                <Receipt className="w-4 h-4 text-[#C6FF00]" /> Payment History ({profilePayments.length})
              </h4>
              {profilePayments.length === 0 ? (
                <p className="text-xs text-white/45 rounded-xl bg-white/[0.03] p-4">No payments recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {profilePayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.035] border border-white/[0.07] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">{p.plan} • <span className="font-mono text-[#C6FF00]">{formatINR(p.amount)}</span></p>
                        <p className="text-white/45 font-mono">{p.receipt_no} • {p.mode} • {formatDateDDMMYYYY(p.paid_at)}</p>
                      </div>
                      <button
                        onClick={() =>
                          setReceipt({
                            gymName: gym.gym_name,
                            gymCity: gym.city,
                            gymPhone: gym.phone,
                            gymLogoUrl: gym.logo_url,
                            receiptNo: p.receipt_no,
                            memberName: profileMember.name,
                            memberPhone: profileMember.phone,
                            plan: p.plan,
                            amount: p.amount,
                            mode: p.mode,
                            paidAt: p.paid_at,
                            validTill: p.valid_till || profileMember.expiry_date,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/16 text-white font-semibold cursor-pointer"
                      >
                        Receipt
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Attendance History */}
            <div className="space-y-2.5">
              <h4 className="font-display font-bold text-sm flex items-center gap-2 text-white/90">
                <CheckCircle2 className="w-4 h-4 text-[#C6FF00]" /> Attendance History ({profileAttendance.length})
              </h4>
              {profileAttendance.length === 0 ? (
                <p className="text-xs text-white/45 rounded-xl bg-white/[0.03] p-4">No check-ins recorded yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profileAttendance.slice(0, 18).map((a) => (
                    <span
                      key={a.id}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-300 text-[11px] font-mono"
                    >
                      {formatDateDDMMYYYY(a.checked_in_at)} · {formatTime12h(a.checked_in_at)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Member?"
        message={`This will permanently remove ${deleteTarget?.name} along with their payments and attendance history.`}
        confirmLabel="Delete Member"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
};
