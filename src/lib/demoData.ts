import { supabase } from './supabase';
import { addMonthsISO, DEFAULT_PLAN_PRICES, generateReceiptNo, toISODate } from './utils';
import { PlanPrices } from '../types';

const DEMO_TRAINERS = [
  { name: 'Vikram Singh', phone: '9820112233', speciality: 'Strength & Hypertrophy' },
  { name: 'Meera Kulkarni', phone: '9811445566', speciality: 'Fat Loss & Functional Training' },
];

const DEMO_MEMBERS: Array<{
  name: string;
  phone: string;
  gender: 'Male' | 'Female';
  age: number;
  plan: '1 Month' | '3 Months' | '6 Months' | '12 Months';
  expiryOffsetDays: number;
  trainerIdx: number;
  workoutIdx: number;
}> = [
  { name: 'Aarav Sharma', phone: '9876543210', gender: 'Male', age: 26, plan: '3 Months', expiryOffsetDays: 42, trainerIdx: 0, workoutIdx: 2 },
  { name: 'Priya Nair', phone: '9820198201', gender: 'Female', age: 29, plan: '6 Months', expiryOffsetDays: 118, trainerIdx: 1, workoutIdx: 1 },
  { name: 'Rohan Deshmukh', phone: '9765432109', gender: 'Male', age: 24, plan: '1 Month', expiryOffsetDays: 2, trainerIdx: 0, workoutIdx: 0 },
  { name: 'Ananya Verma', phone: '9910293847', gender: 'Female', age: 27, plan: '3 Months', expiryOffsetDays: 5, trainerIdx: 1, workoutIdx: 1 },
  { name: 'Kabir Patel', phone: '9898765432', gender: 'Male', age: 31, plan: '12 Months', expiryOffsetDays: 210, trainerIdx: 0, workoutIdx: 2 },
  { name: 'Sneha Reddy', phone: '9000112233', gender: 'Female', age: 25, plan: '1 Month', expiryOffsetDays: -4, trainerIdx: 1, workoutIdx: 1 },
  { name: 'Arjun Malhotra', phone: '9810998877', gender: 'Male', age: 28, plan: '3 Months', expiryOffsetDays: -11, trainerIdx: 0, workoutIdx: 2 },
  { name: 'Neha Joshi', phone: '9730112244', gender: 'Female', age: 32, plan: '6 Months', expiryOffsetDays: 74, trainerIdx: 1, workoutIdx: 0 },
  { name: 'Siddharth Rao', phone: '9845098450', gender: 'Male', age: 23, plan: '1 Month', expiryOffsetDays: 1, trainerIdx: 0, workoutIdx: 0 },
  { name: 'Pooja Iyer', phone: '9884123456', gender: 'Female', age: 30, plan: '3 Months', expiryOffsetDays: 33, trainerIdx: 1, workoutIdx: 1 },
  { name: 'Karan Mehta', phone: '9825123456', gender: 'Male', age: 27, plan: '1 Month', expiryOffsetDays: -2, trainerIdx: 0, workoutIdx: 2 },
  { name: 'Divya Krishnan', phone: '9444011223', gender: 'Female', age: 26, plan: '12 Months', expiryOffsetDays: 260, trainerIdx: 1, workoutIdx: 1 },
  { name: 'Aditya Gupta', phone: '9833001122', gender: 'Male', age: 34, plan: '6 Months', expiryOffsetDays: 6, trainerIdx: 0, workoutIdx: 2 },
  { name: 'Riya Chatterjee', phone: '9830112299', gender: 'Female', age: 22, plan: '1 Month', expiryOffsetDays: 19, trainerIdx: 1, workoutIdx: 0 },
  { name: 'Varun Kapoor', phone: '9818002244', gender: 'Male', age: 29, plan: '3 Months', expiryOffsetDays: -7, trainerIdx: 0, workoutIdx: 2 },
];

export async function loadDemoDataForGym(gymId: string, planPrices?: PlanPrices) {
  if (!supabase) throw new Error('Supabase not configured');
  const prices = { ...DEFAULT_PLAN_PRICES, ...(planPrices || {}) };

  // Avoid duplicate demo data
  const { data: existingDemo } = await supabase
    .from('members')
    .select('id')
    .eq('gym_id', gymId)
    .eq('is_demo', true)
    .limit(1);

  if (existingDemo && existingDemo.length > 0) {
    throw new Error('Demo data is already loaded. Clear demo data first if you want to reload it.');
  }

  // Ensure workout plans exist
  const { data: existingPlans } = await supabase
    .from('workout_plans')
    .select('id, name')
    .eq('gym_id', gymId)
    .order('created_at', { ascending: true });

  const planIds = (existingPlans || []).map((p) => p.id);

  // Add 2 demo trainers if fewer than 2 trainers exist
  const { data: existingTrainers } = await supabase
    .from('trainers')
    .select('id, name')
    .eq('gym_id', gymId);

  let trainerIds: string[] = (existingTrainers || []).map((t) => t.id);
  if (trainerIds.length < 2) {
    const { data: insertedTrainers, error: tErr } = await supabase
      .from('trainers')
      .insert(
        DEMO_TRAINERS.map((t) => ({
          gym_id: gymId,
          name: t.name,
          phone: t.phone,
          speciality: t.speciality,
        }))
      )
      .select('id');
    if (tErr) throw tErr;
    trainerIds = [...trainerIds, ...(insertedTrainers || []).map((t) => t.id)];
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const memberRows = DEMO_MEMBERS.map((m, idx) => {
    const expiry = new Date(today);
    expiry.setDate(expiry.getDate() + m.expiryOffsetDays);
    const months =
      m.plan === '12 Months' ? 12 : m.plan === '6 Months' ? 6 : m.plan === '3 Months' ? 3 : 1;
    const start = new Date(expiry);
    start.setMonth(start.getMonth() - months);

    // Ensure created_at spans last 6 months nicely for Reports
    const createdAt = new Date(today);
    createdAt.setMonth(createdAt.getMonth() - (idx % 6));
    createdAt.setDate(Math.max(1, Math.min(25, 3 + idx)));

    return {
      gym_id: gymId,
      name: m.name,
      phone: m.phone,
      gender: m.gender,
      age: m.age,
      plan: m.plan,
      fee: Number(prices[m.plan] || DEFAULT_PLAN_PRICES[m.plan]),
      start_date: toISODate(start),
      expiry_date: toISODate(expiry),
      trainer_id: trainerIds[m.trainerIdx % trainerIds.length] || null,
      workout_plan_id: planIds.length > 0 ? planIds[m.workoutIdx % planIds.length] : null,
      photo_url: null,
      is_demo: true,
      created_at: createdAt.toISOString(),
    };
  });

  const { data: insertedMembers, error: mErr } = await supabase
    .from('members')
    .insert(memberRows)
    .select('*');
  if (mErr) throw mErr;

  const modes: Array<'UPI' | 'Cash' | 'Card'> = ['UPI', 'UPI', 'UPI', 'Cash', 'Card'];
  const paymentRows: Array<{
    gym_id: string;
    member_id: string;
    receipt_no: string;
    plan: string;
    amount: number;
    mode: string;
    paid_at: string;
    valid_till: string;
    is_demo: boolean;
  }> = [];

  const attendanceRows: Array<{
    gym_id: string;
    member_id: string;
    checked_in_at: string;
    is_demo: boolean;
  }> = [];

  (insertedMembers || []).forEach((member, i) => {
    // Current membership payment
    const mode = modes[i % modes.length];
    const startDate = new Date(`${member.start_date}T10:30:00`);
    const safePaidAt = startDate > today ? new Date(today.getTime() - 86400000 * 2) : startDate;

    paymentRows.push({
      gym_id: gymId,
      member_id: member.id,
      receipt_no: generateReceiptNo(),
      plan: member.plan,
      amount: member.fee,
      mode,
      paid_at: safePaidAt.toISOString(),
      valid_till: member.expiry_date,
      is_demo: true,
    });

    // Add realistic historical payments spread over the last 6 months
    const monthOffsets = [5, 4, 3, 2, 1, 0];
    const histMonth = monthOffsets[i % monthOffsets.length];
    const histDate = new Date(today.getFullYear(), today.getMonth() - histMonth, 5 + (i % 18), 11, 15);
    const histPlan = i % 3 === 0 ? '3 Months' : '1 Month';
    const histAmount = Number(prices[histPlan] || (histPlan === '3 Months' ? 2700 : 1000));
    paymentRows.push({
      gym_id: gymId,
      member_id: member.id,
      receipt_no: generateReceiptNo(),
      plan: histPlan,
      amount: histAmount,
      mode: modes[(i + 1) % modes.length],
      paid_at: histDate.toISOString(),
      valid_till: addMonthsISO(toISODate(histDate), histPlan),
      is_demo: true,
    });

    // Attendance check-ins over the last 20 days for active/due-soon members
    if (DEMO_MEMBERS[i]?.expiryOffsetDays >= -2) {
      const daysBackList = [0, 1, 2, 4, 6, 8, 11, 14].slice(0, 3 + (i % 5));
      daysBackList.forEach((daysBack, j) => {
        const d = new Date(today);
        d.setDate(d.getDate() - daysBack - (i % 2));
        if (d > today) return;
        d.setHours(6 + ((i + j) % 13), (i * 13 + j * 7) % 60, 0, 0);
        attendanceRows.push({
          gym_id: gymId,
          member_id: member.id,
          checked_in_at: d.toISOString(),
          is_demo: true,
        });
      });
    }
  });

  if (paymentRows.length > 0) {
    const { error: pErr } = await supabase.from('payments').insert(paymentRows);
    if (pErr) throw pErr;
  }

  if (attendanceRows.length > 0) {
    const { error: aErr } = await supabase.from('attendance').insert(attendanceRows);
    if (aErr) throw aErr;
  }

  return {
    membersAdded: insertedMembers?.length || 0,
    paymentsAdded: paymentRows.length,
    checkInsAdded: attendanceRows.length,
  };
}

export async function clearDemoDataForGym(gymId: string) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error: aErr } = await supabase.from('attendance').delete().eq('gym_id', gymId).eq('is_demo', true);
  if (aErr) throw aErr;
  const { error: pErr } = await supabase.from('payments').delete().eq('gym_id', gymId).eq('is_demo', true);
  if (pErr) throw pErr;
  const { error: mErr } = await supabase.from('members').delete().eq('gym_id', gymId).eq('is_demo', true);
  if (mErr) throw mErr;
}
