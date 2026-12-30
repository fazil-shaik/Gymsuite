import React, { useState } from 'react';
import { Plus, Phone, Users, Edit3, Trash2, Loader2, Award } from 'lucide-react';
import { Gym, Member, Trainer } from '../../types';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { supabase } from '../../lib/supabase';
import { cleanIndianPhone, formatIndianPhone, getInitials } from '../../lib/utils';

interface TrainersViewProps {
  gym: Gym;
  trainers: Trainer[];
  members: Member[];
  onRefresh: () => Promise<void>;
}

export const TrainersView: React.FC<TrainersViewProps> = ({ gym, trainers, members, onRefresh }) => {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trainer | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [speciality, setSpeciality] = useState('Strength & Conditioning');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setSpeciality('Strength & Conditioning');
    setModalOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditing(t);
    setName(t.name);
    setPhone(t.phone);
    setSpeciality(t.speciality);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    try {
      const payload = {
        gym_id: gym.id,
        name: name.trim(),
        phone: cleanIndianPhone(phone),
        speciality: speciality.trim() || 'Fitness Coach',
      };
      if (editing) {
        const { error } = await supabase.from('trainers').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success(`Updated ${payload.name}`);
      } else {
        const { error } = await supabase.from('trainers').insert(payload);
        if (error) throw error;
        toast.success(`${payload.name} added to your team!`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save trainer.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('trainers').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success(`${deleteTarget.name} removed.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove trainer.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Trainers</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">Manage coaches and view their assigned clients</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm lime-glow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Trainer
        </button>
      </div>

      {trainers.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-lg text-white/80">No trainers added yet</p>
          <p className="text-sm text-white/45">Add your gym coaches to assign them to members.</p>
          <button
            onClick={openAdd}
            className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add First Trainer
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trainers.map((t) => {
            const assigned = members.filter((m) => m.trainer_id === t.id);
            return (
              <div key={t.id} className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-13 h-13 rounded-2xl bg-[#C6FF00]/15 text-[#C6FF00] border border-[#C6FF00]/30 font-display font-bold text-lg flex items-center justify-center shrink-0">
                      {getInitials(t.name)}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-xl text-white">{t.name}</h3>
                      <p className="text-xs text-[#C6FF00] flex items-center gap-1 mt-0.5">
                        <Award className="w-3.5 h-3.5" /> {t.speciality}
                      </p>
                      <p className="text-xs text-white/55 font-mono flex items-center gap-1 mt-1">
                        <Phone className="w-3 h-3" /> {formatIndianPhone(t.phone)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openEdit(t)}
                      className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-white/80 cursor-pointer"
                      aria-label="Edit trainer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(t)}
                      className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                      aria-label="Delete trainer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
                  <p className="text-xs font-semibold text-white/60 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#C6FF00]" /> Assigned Members ({assigned.length})
                  </p>
                  {assigned.length === 0 ? (
                    <p className="text-xs text-white/40">No members assigned yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {assigned.map((m) => (
                        <span
                          key={m.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-white/85"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C6FF00]" />
                          {m.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Trainer' : 'Add Trainer'} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs text-white/60 font-medium block mb-1">Trainer Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Vikram Singh"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-white/60 font-medium block mb-1">Mobile Number (+91)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9820112233"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-white/60 font-medium block mb-1">Speciality</label>
            <input
              type="text"
              required
              value={speciality}
              onChange={(e) => setSpeciality(e.target.value)}
              placeholder="Fat Loss, Strength & Mobility"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {editing ? 'Save Trainer' : 'Add Trainer'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Trainer?"
        message={`Members assigned to ${deleteTarget?.name} will be unassigned automatically.`}
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
