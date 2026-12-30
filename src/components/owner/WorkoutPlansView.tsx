import React, { useState } from 'react';
import { Dumbbell, Edit3, Plus, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { Gym, WorkoutDay, WorkoutPlan } from '../../types';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { supabase } from '../../lib/supabase';
import { DEFAULT_WORKOUT_TEMPLATES } from '../../lib/utils';

interface WorkoutPlansViewProps {
  gym: Gym;
  workoutPlans: WorkoutPlan[];
  onRefresh: () => Promise<void>;
}

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const WorkoutPlansView: React.FC<WorkoutPlansViewProps> = ({ gym, workoutPlans, onRefresh }) => {
  const toast = useToast();
  const [editing, setEditing] = useState<WorkoutPlan | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutPlan | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [days, setDays] = useState<WorkoutDay[]>(
    WEEK_DAYS.map((d) => ({ day: d, focus: '', exercises: [] }))
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDays(WEEK_DAYS.map((d) => ({ day: d, focus: 'Training Day', exercises: [] })));
    setModalOpen(true);
  };

  const openEdit = (plan: WorkoutPlan) => {
    setEditing(plan);
    setName(plan.name);
    setDescription(plan.description || '');
    const normalized = WEEK_DAYS.map((d) => {
      const found = (plan.days || []).find((x) => x.day === d);
      return found || { day: d, focus: '', exercises: [] };
    });
    setDays(normalized);
    setModalOpen(true);
  };

  const handleSeedTemplates = async () => {
    if (!supabase) return;
    setSeeding(true);
    try {
      const { error } = await supabase.from('workout_plans').insert(
        DEFAULT_WORKOUT_TEMPLATES.map((tpl) => ({
          gym_id: gym.id,
          name: tpl.name,
          description: tpl.description,
          days: tpl.days,
        }))
      );
      if (error) throw error;
      toast.success('Added 3 ready workout plan templates!');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create templates.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    try {
      const payload = {
        gym_id: gym.id,
        name: name.trim(),
        description: description.trim(),
        days: days.map((d) => ({
          day: d.day,
          focus: d.focus.trim(),
          exercises: d.exercises.map((ex) => ex.trim()).filter(Boolean),
        })),
      };
      if (editing) {
        const { error } = await supabase.from('workout_plans').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success(`Updated "${payload.name}"`);
      } else {
        const { error } = await supabase.from('workout_plans').insert(payload);
        if (error) throw error;
        toast.success(`Created "${payload.name}"`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save workout plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('workout_plans').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete workout plan.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Workout Plans</h1>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">
            6-day weekly splits shown directly inside the Member App
          </p>
        </div>
        <div className="flex gap-2">
          {workoutPlans.length === 0 && (
            <button
              onClick={handleSeedTemplates}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#C6FF00]" />}
              Add 3 Templates
            </button>
          )}
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF00] hover:brightness-110 text-[#0A0A0A] font-display font-bold text-sm lime-glow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Plan
          </button>
        </div>
      </div>

      {workoutPlans.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-lg">No workout plans yet</p>
          <p className="text-sm text-white/45">Click "Add 3 Templates" to load Beginner, Fat Loss & Muscle Gain splits.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {workoutPlans.map((plan) => (
            <div key={plan.id} className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] flex items-center justify-center shrink-0">
                    <Dumbbell className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-xl text-white">{plan.name}</h3>
                    <p className="text-xs text-white/55 mt-0.5">{plan.description}</p>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => openEdit(plan)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Split
                  </button>
                  <button
                    onClick={() => setDeleteTarget(plan)}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {(plan.days || []).map((d) => (
                  <div key={d.day} className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#C6FF00]">
                        {d.day}
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-white">{d.focus || 'Workout'}</p>
                    <ul className="space-y-1 text-xs text-white/60">
                      {(d.exercises || []).map((ex, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-[#C6FF00] mt-0.5">•</span>
                          <span>{ex}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Create Workout Plan Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Workout Plan'}
        subtitle="Customize the 6-day weekly split (one exercise per line)"
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Plan Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Fat Loss Shred"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/60 font-medium block mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary for members"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {days.map((d, idx) => (
              <div key={d.day} className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5">
                <p className="text-xs font-mono font-bold uppercase text-[#C6FF00]">{d.day}</p>
                <input
                  type="text"
                  value={d.focus}
                  onChange={(e) => {
                    const copy = [...days];
                    copy[idx] = { ...copy[idx], focus: e.target.value };
                    setDays(copy);
                  }}
                  placeholder="Focus (e.g. Chest & Triceps)"
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 focus:border-[#C6FF00] outline-none text-xs font-semibold"
                />
                <textarea
                  rows={4}
                  value={d.exercises.join('\n')}
                  onChange={(e) => {
                    const copy = [...days];
                    copy[idx] = { ...copy[idx], exercises: e.target.value.split('\n') };
                    setDays(copy);
                  }}
                  placeholder={'Bench Press — 4×10\nIncline Dumbbell Press — 3×12'}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/10 focus:border-[#C6FF00] outline-none text-xs font-mono resize-none"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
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
              Save Workout Plan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Workout Plan?"
        message={`Remove "${deleteTarget?.name}"? Members using it will keep their profiles.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
