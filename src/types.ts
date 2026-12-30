export type SubscriptionPlan = 'basic' | 'pro';
export type GymStatus = 'trial' | 'active' | 'expired' | 'suspended';
export type MembershipPlanName = '1 Month' | '3 Months' | '6 Months' | '12 Months';
export type PaymentMode = 'UPI' | 'Cash' | 'Card';

export interface PlanPrices {
  '1 Month': number;
  '3 Months': number;
  '6 Months': number;
  '12 Months': number;
  [key: string]: number;
}

export interface Gym {
  id: string;
  owner_id: string;
  owner_name: string;
  gym_name: string;
  city: string;
  phone: string;
  email: string;
  plan: SubscriptionPlan;
  status: GymStatus;
  trial_ends_at: string;
  plan_ends_at: string | null;
  gym_code: string;
  logo_url: string | null;
  plan_prices: PlanPrices;
  created_at: string;
}

export interface Trainer {
  id: string;
  gym_id: string;
  name: string;
  phone: string;
  speciality: string;
  created_at: string;
}

export interface WorkoutDay {
  day: string;
  focus: string;
  exercises: string[];
}

export interface WorkoutPlan {
  id: string;
  gym_id: string;
  name: string;
  description: string;
  days: WorkoutDay[];
  created_at: string;
}

export interface Member {
  id: string;
  gym_id: string;
  name: string;
  phone: string;
  gender: string;
  age: number | null;
  plan: string;
  fee: number;
  start_date: string;
  expiry_date: string;
  trainer_id: string | null;
  workout_plan_id: string | null;
  photo_url: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  gym_id: string;
  member_id: string;
  receipt_no: string;
  plan: string;
  amount: number;
  mode: string;
  paid_at: string;
  valid_till: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Attendance {
  id: string;
  gym_id: string;
  member_id: string;
  checked_in_at: string;
  is_demo: boolean;
}

export interface PaymentRequest {
  id: string;
  gym_id: string;
  plan: SubscriptionPlan;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  razorpay_link_499: string;
  razorpay_link_999: string;
  updated_at?: string;
}

export interface MemberPortalData {
  member: {
    id: string;
    name: string;
    phone: string;
    gender: string;
    age: number | null;
    plan: string;
    fee: number;
    start_date: string;
    expiry_date: string;
    photo_url: string | null;
  };
  gym: {
    id: string;
    gym_name: string;
    owner_name: string;
    city: string;
    phone: string;
    logo_url: string | null;
    gym_code: string;
    plan_prices: PlanPrices;
  };
  trainer: {
    id: string;
    name: string;
    phone: string;
    speciality: string;
  } | null;
  workout_plan: {
    id: string;
    name: string;
    description: string;
    days: WorkoutDay[];
  } | null;
  payments: Array<{
    id: string;
    receipt_no: string;
    plan: string;
    amount: number;
    mode: string;
    paid_at: string;
    valid_till: string | null;
  }>;
  attendance: Array<{
    id: string;
    checked_in_at: string;
  }>;
}

export interface ReceiptData {
  gymName: string;
  gymCity?: string;
  gymPhone?: string;
  gymLogoUrl?: string | null;
  receiptNo: string;
  memberName: string;
  memberPhone: string;
  plan: string;
  amount: number;
  mode: string;
  paidAt: string;
  validTill: string;
}

export type OwnerTab =
  | 'dashboard'
  | 'members'
  | 'fees'
  | 'checkin'
  | 'trainers'
  | 'workouts'
  | 'reports'
  | 'subscription'
  | 'settings';
