import { MembershipPlanName, PlanPrices, ReceiptData, WorkoutDay } from '../types';

export const DEFAULT_PLAN_PRICES: PlanPrices = {
  '1 Month': 1000,
  '3 Months': 2700,
  '6 Months': 5000,
  '12 Months': 9000,
};

export const MEMBERSHIP_PLANS: Array<{ name: MembershipPlanName; months: number }> = [
  { name: '1 Month', months: 1 },
  { name: '3 Months', months: 3 },
  { name: '6 Months', months: 6 },
  { name: '12 Months', months: 12 },
];

export function formatINR(amount: number): string {
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateDDMMYYYY(input: string | Date | null | undefined): string {
  if (!input) return '—';
  const d = typeof input === 'string'
    ? (input.length === 10 ? new Date(`${input}T00:00:00`) : new Date(input))
    : input;
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatTime12h(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function toISODate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addMonthsISO(startDateISO: string, planName: string): string {
  const found = MEMBERSHIP_PLANS.find((p) => p.name === planName);
  const months = found ? found.months : 1;
  const d = startDateISO.length === 10
    ? new Date(`${startDateISO}T00:00:00`)
    : new Date(startDateISO);
  if (Number.isNaN(d.getTime())) return todayISO();
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) {
    d.setDate(0);
  }
  return toISODate(d);
}

export function getPlanMonths(planName: string): number {
  return MEMBERSHIP_PLANS.find((p) => p.name === planName)?.months ?? 1;
}

export function getDaysLeft(expiryDateISO: string | null | undefined): number {
  if (!expiryDateISO) return -999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = expiryDateISO.length === 10
    ? new Date(`${expiryDateISO}T00:00:00`)
    : new Date(expiryDateISO);
  expiry.setHours(0, 0, 0, 0);
  return Math.round((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export type MemberStatusKind = 'active' | 'due_soon' | 'expired';

export function getMemberStatus(expiryDateISO: string): MemberStatusKind {
  const left = getDaysLeft(expiryDateISO);
  if (left < 0) return 'expired';
  if (left <= 7) return 'due_soon';
  return 'active';
}

export function cleanIndianPhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function formatIndianPhone(phone: string): string {
  const clean = cleanIndianPhone(phone);
  if (clean.length === 10) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return phone || '—';
}

export function buildWhatsAppURL(phone: string, message: string): string {
  const clean = cleanIndianPhone(phone);
  return `https://wa.me/91${clean}?text=${encodeURIComponent(message)}`;
}

export function buildReminderMessage(opts: {
  name: string;
  plan: string;
  gymName: string;
  expiryDate: string;
  amount: number;
}): string {
  return `Hi ${opts.name}, your ${opts.plan} membership at ${opts.gymName} expires on ${formatDateDDMMYYYY(opts.expiryDate)}. Please renew to continue your workouts. Fee: ${formatINR(opts.amount)}. Thank you! 💪`;
}

export function buildReceiptMessage(receipt: ReceiptData): string {
  return [
    `✅ *Payment Receipt — ${receipt.gymName}*`,
    `Receipt No: ${receipt.receiptNo}`,
    `Member: ${receipt.memberName}`,
    `Plan: ${receipt.plan}`,
    `Amount Paid: ${formatINR(receipt.amount)} (${receipt.mode})`,
    `Date: ${formatDateDDMMYYYY(receipt.paidAt)}`,
    `Valid Till: ${formatDateDDMMYYYY(receipt.validTill)}`,
    ``,
    `Thank you for training with us! 💪`,
  ].join('\n');
}

export function isSafeHttpsUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function generateGymCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function generateReceiptNo(): string {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const buf = new Uint16Array(1);
  crypto.getRandomValues(buf);
  const rand = 1000 + (buf[0] % 9000);
  return `GS-${yy}${mm}-${rand}`;
}

export function getInitials(name: string): string {
  return (name || 'GS')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function getMonthShortLabel(date: Date): string {
  return date.toLocaleString('en-IN', { month: 'short' });
}

export function getTodayWeekdayName(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

export const DEFAULT_WORKOUT_TEMPLATES: Array<{
  name: string;
  description: string;
  days: WorkoutDay[];
}> = [
  {
    name: 'Beginner Full-Body Split',
    description: 'Ideal for new joiners building foundational strength, posture, and gym consistency over 6 days.',
    days: [
      {
        day: 'Monday',
        focus: 'Chest & Triceps',
        exercises: ['Incline Dumbbell Press — 3×12', 'Flat Machine Chest Press — 3×12', 'Pec Deck Fly — 3×15', 'Cable Rope Pushdown — 3×12', 'Overhead Dumbbell Extension — 2×12'],
      },
      {
        day: 'Tuesday',
        focus: 'Back & Biceps',
        exercises: ['Lat Pulldown (Wide Grip) — 3×12', 'Seated Cable Row — 3×12', 'Single-Arm Dumbbell Row — 3×10', 'Barbell Curl — 3×12', 'Hammer Curl — 2×12'],
      },
      {
        day: 'Wednesday',
        focus: 'Legs & Core',
        exercises: ['Goblet Squat — 3×12', 'Leg Press — 3×12', 'Seated Leg Curl — 3×12', 'Standing Calf Raise — 3×15', 'Plank Hold — 3×40 sec'],
      },
      {
        day: 'Thursday',
        focus: 'Shoulders & Abs',
        exercises: ['Dumbbell Shoulder Press — 3×12', 'Lateral Raise — 3×15', 'Face Pull — 3×15', 'Dumbbell Shrugs — 3×12', 'Hanging Knee Raise — 3×12'],
      },
      {
        day: 'Friday',
        focus: 'Full Body Circuit',
        exercises: ['Push-ups — 3×12', 'Bodyweight Squats — 3×15', 'Assisted Pull-ups — 3×10', 'Dumbbell Lunges — 3×10 each', 'Mountain Climbers — 3×30 sec'],
      },
      {
        day: 'Saturday',
        focus: 'Cardio & Mobility',
        exercises: ['Incline Treadmill Walk — 20 min', 'Stationary Cycling — 10 min', 'Foam Rolling — 10 min', 'Hip & Hamstring Stretch — 10 min'],
      },
    ],
  },
  {
    name: 'Fat Loss Shred',
    description: 'High-calorie-burn metabolic split combining compound lifts, supersets, and conditioned cardio.',
    days: [
      {
        day: 'Monday',
        focus: 'Upper Push + HIIT',
        exercises: ['Dumbbell Bench Press — 4×12', 'Standing Overhead Press — 3×12', 'Incline Push-ups — 3×15', 'Tricep Dips — 3×12', 'Treadmill Sprint Intervals — 12 min'],
      },
      {
        day: 'Tuesday',
        focus: 'Lower Body Burn',
        exercises: ['Barbell Back Squat — 4×12', 'Romanian Deadlift — 3×12', 'Walking Lunges — 3×12 each', 'Leg Extension — 3×15', 'Jump Rope — 5×1 min'],
      },
      {
        day: 'Wednesday',
        focus: 'Back, Biceps & Core',
        exercises: ['Pull-ups / Lat Pulldown — 4×12', 'Bent-Over Row — 3×12', 'Cable Straight-Arm Pulldown — 3×15', 'Incline Dumbbell Curl — 3×12', 'Russian Twists — 3×20'],
      },
      {
        day: 'Thursday',
        focus: 'Metabolic Conditioning',
        exercises: ['Kettlebell Swings — 4×20', 'Burpees — 4×12', 'Battle Ropes — 4×30 sec', 'Box Step-ups — 3×12 each', 'Plank Shoulder Taps — 3×20'],
      },
      {
        day: 'Friday',
        focus: 'Shoulders & Arms Superset',
        exercises: ['Arnold Press — 3×12', 'Lateral + Front Raise — 3×12', 'Cable Curl + Pushdown — 3×15', 'Reverse Crunch — 3×15', 'Incline Walk — 15 min'],
      },
      {
        day: 'Saturday',
        focus: 'Active Cardio & Abs',
        exercises: ['Stairmaster / Cycling — 25 min', 'Bicycle Crunch — 3×20', 'Leg Raises — 3×15', 'Side Plank — 3×30 sec each', 'Full Body Stretch — 10 min'],
      },
    ],
  },
  {
    name: 'Muscle Gain Hypertrophy',
    description: 'Progressive overload 6-day Push/Pull/Legs hypertrophy program focused on lean muscle size.',
    days: [
      {
        day: 'Monday',
        focus: 'Push (Chest Focus)',
        exercises: ['Barbell Flat Bench Press — 4×8', 'Incline Dumbbell Press — 4×10', 'Cable Crossover — 3×12', 'Seated Dumbbell Press — 3×10', 'Cable Lateral Raise — 4×15', 'Rope Pushdown — 3×12'],
      },
      {
        day: 'Tuesday',
        focus: 'Pull (Back Width)',
        exercises: ['Weighted Pull-ups / Lat Pulldown — 4×10', 'T-Bar Row — 4×10', 'Chest-Supported Row — 3×12', 'Rear Delt Fly — 3×15', 'EZ-Bar Curl — 4×10', 'Hammer Curl — 3×12'],
      },
      {
        day: 'Wednesday',
        focus: 'Legs (Quads Focus)',
        exercises: ['Barbell Squat — 4×8', 'Hack Squat / Leg Press — 4×10', 'Bulgarian Split Squat — 3×10', 'Leg Extension — 3×15', 'Standing Calf Raise — 4×15'],
      },
      {
        day: 'Thursday',
        focus: 'Push (Shoulder Focus)',
        exercises: ['Barbell Overhead Press — 4×8', 'Incline Machine Press — 3×10', 'Dumbbell Lateral Raise — 4×15', 'Dips — 3×12', 'Skull Crushers — 3×12', 'Overhead Cable Extension — 3×12'],
      },
      {
        day: 'Friday',
        focus: 'Pull (Back Thickness)',
        exercises: ['Deadlift — 3×6', 'Bent-Over Barbell Row — 4×8', 'Close-Grip Lat Pulldown — 3×12', 'Face Pull — 3×15', 'Preacher Curl — 3×12', 'Concentration Curl — 3×12'],
      },
      {
        day: 'Saturday',
        focus: 'Legs (Hamstrings & Glutes)',
        exercises: ['Romanian Deadlift — 4×10', 'Lying Leg Curl — 4×12', 'Hip Thrust — 3×12', 'Walking Lunges — 3×12 each', 'Seated Calf Raise — 4×15', 'Cable Crunch — 3×15'],
      },
    ],
  },
];
