import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { SUPER_ADMIN_EMAIL } from './config';
import { checkDatabaseReady, SchemaCheckResult, supabase } from './lib/supabase';
import {
  Attendance,
  Gym,
  Member,
  MemberPortalData,
  OwnerTab,
  Payment,
  PaymentRequest,
  PlatformSettings,
  SubscriptionPlan,
  Trainer,
  WorkoutPlan,
} from './types';
import { DEFAULT_PLAN_PRICES, DEFAULT_WORKOUT_TEMPLATES, generateGymCode, getDaysLeft } from './lib/utils';
import { BrandLogo } from './components/ui/BrandLogo';
import { useToast } from './components/ui/Toast';
import { SetupScreen } from './components/SetupScreen';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { MemberPortal } from './components/MemberPortal';
import { OwnerLayout } from './components/owner/OwnerLayout';
import { DashboardView } from './components/owner/DashboardView';
import { MembersView } from './components/owner/MembersView';
import { FeesView } from './components/owner/FeesView';
import { CheckInDesk } from './components/owner/CheckInDesk';
import { TrainersView } from './components/owner/TrainersView';
import { WorkoutPlansView } from './components/owner/WorkoutPlansView';
import { ReportsView } from './components/owner/ReportsView';
import { SubscriptionView } from './components/owner/SubscriptionView';
import { SettingsView } from './components/owner/SettingsView';
import { SuspendedScreen } from './components/owner/SuspendedScreen';
import { SuperAdminPanel } from './components/admin/SuperAdminPanel';

const MEMBER_SESSION_KEY = 'gymsuite_member_session';

type ViewState = 'landing' | 'auth' | 'member';

export const App: React.FC = () => {
  const toast = useToast();

  // Database health check
  const [schemaStatus, setSchemaStatus] = useState<SchemaCheckResult | null>(null);
  const [booting, setBooting] = useState(true);

  // Navigation / Auth state
  const [view, setView] = useState<ViewState>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authTab, setAuthTab] = useState<'owner' | 'member'>('owner');
  const [authPlan, setAuthPlan] = useState<SubscriptionPlan>('pro');
  const [session, setSession] = useState<Session | null>(null);

  // Member Portal state
  const [memberPortalData, setMemberPortalData] = useState<MemberPortalData | null>(null);
  const [memberCreds, setMemberCreds] = useState<{ gymCode: string; phone: string } | null>(null);

  // Owner Panel state
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('dashboard');
  const [gym, setGym] = useState<Gym | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);
  const [loadingOwnerData, setLoadingOwnerData] = useState(false);

  const isSuperAdmin = useMemo(() => {
    return (session?.user?.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  }, [session]);

  const verifyDatabase = useCallback(async () => {
    const res = await checkDatabaseReady();
    setSchemaStatus(res);
    return res.ok;
  }, []);

  const loadOwnerWorkspace = useCallback(async (activeSession: Session) => {
    if (!supabase) return;
    if ((activeSession.user.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) return;

    setLoadingOwnerData(true);
    try {
      let { data: gymRow, error: gymErr } = await supabase
        .from('gyms')
        .select('*')
        .eq('owner_id', activeSession.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (gymErr) throw gymErr;

      // Auto-provision gym row if user exists in auth without a gym row
      if (!gymRow) {
        const trialEnds = new Date();
        trialEnds.setDate(trialEnds.getDate() + 14);
        const meta = activeSession.user.user_metadata || {};
        const { data: createdGym, error: createErr } = await supabase
          .from('gyms')
          .insert({
            owner_id: activeSession.user.id,
            owner_name: meta.owner_name || activeSession.user.email?.split('@')[0] || 'Gym Owner',
            gym_name: meta.gym_name || 'My Gym',
            city: '',
            phone: '',
            email: activeSession.user.email || '',
            plan: 'pro',
            status: 'trial',
            trial_ends_at: trialEnds.toISOString(),
            gym_code: generateGymCode(),
            plan_prices: DEFAULT_PLAN_PRICES,
          })
          .select('*')
          .single();
        if (createErr) throw createErr;
        gymRow = createdGym;
      }

      const currentGym = gymRow as Gym;
      setGym(currentGym);

      if (currentGym.status === 'suspended') {
        setMembers([]);
        setTrainers([]);
        setPayments([]);
        setAttendance([]);
        setPaymentRequests([]);
        setPlatformSettings(null);
        setWorkoutPlans([]);
        return;
      }

      const [mRes, tRes, wpRes, pRes, aRes, prRes, psRes] = await Promise.all([
        supabase.from('members').select('*').eq('gym_id', currentGym.id).order('created_at', { ascending: false }),
        supabase.from('trainers').select('*').eq('gym_id', currentGym.id).order('created_at', { ascending: true }),
        supabase.from('workout_plans').select('*').eq('gym_id', currentGym.id).order('created_at', { ascending: true }),
        supabase.from('payments').select('*').eq('gym_id', currentGym.id).order('paid_at', { ascending: false }),
        supabase.from('attendance').select('*').eq('gym_id', currentGym.id).order('checked_in_at', { ascending: false }).limit(500),
        supabase.from('payment_requests').select('*').eq('gym_id', currentGym.id).order('created_at', { ascending: false }),
        supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      setMembers((mRes.data || []) as Member[]);
      setTrainers((tRes.data || []) as Trainer[]);
      setPayments((pRes.data || []) as Payment[]);
      setAttendance((aRes.data || []) as Attendance[]);
      setPaymentRequests((prRes.data || []) as PaymentRequest[]);
      setPlatformSettings((psRes.data as PlatformSettings) || null);

      // Seed 3 ready workout plan templates automatically on first login if none exist
      let plans = (wpRes.data || []) as WorkoutPlan[];
      if (plans.length === 0) {
        const { data: seeded } = await supabase
          .from('workout_plans')
          .insert(
            DEFAULT_WORKOUT_TEMPLATES.map((tpl) => ({
              gym_id: currentGym.id,
              name: tpl.name,
              description: tpl.description,
              days: tpl.days,
            }))
          )
          .select('*');
        if (seeded) plans = seeded as WorkoutPlan[];
      }
      setWorkoutPlans(plans);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load gym workspace.');
    } finally {
      setLoadingOwnerData(false);
    }
  }, [toast]);

  // Initial boot
  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      const ready = await verifyDatabase();
      if (!mounted) return;

      if (ready && supabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted) {
          setSession(data.session);
          if (data.session) {
            await loadOwnerWorkspace(data.session);
          } else {
            // Check saved member session
            const saved = localStorage.getItem(MEMBER_SESSION_KEY);
            if (saved) {
              try {
                const parsed = JSON.parse(saved) as { gymCode: string; phone: string };
                const { data: rpc } = await supabase.rpc('member_portal', {
                  p_gym_code: parsed.gymCode,
                  p_phone: parsed.phone,
                });
                if (rpc && !rpc.error && mounted) {
                  setMemberCreds(parsed);
                  setMemberPortalData(rpc as MemberPortalData);
                  setView('member');
                } else {
                  localStorage.removeItem(MEMBER_SESSION_KEY);
                }
              } catch {
                localStorage.removeItem(MEMBER_SESSION_KEY);
              }
            }
          }
        }
      }
      if (mounted) setBooting(false);
    };

    boot();

    if (!supabase) return () => { mounted = false; };
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        loadOwnerWorkspace(newSession);
      } else {
        setGym(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [verifyDatabase, loadOwnerWorkspace]);

  const handleRetrySetup = async () => {
    const ok = await verifyDatabase();
    if (ok) {
      toast.success('Database connected! Welcome to GymSuite 🚀');
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        setSession(data.session);
        if (data.session) await loadOwnerWorkspace(data.session);
      }
    } else {
      toast.error('Tables not found yet. Please make sure you clicked Run in Supabase SQL Editor.');
    }
  };

  const clearMemberSession = useCallback(() => {
    localStorage.removeItem(MEMBER_SESSION_KEY);
    setMemberPortalData(null);
    setMemberCreds(null);
    setView('landing');
  }, []);

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(MEMBER_SESSION_KEY);
    setSession(null);
    setGym(null);
    setMemberPortalData(null);
    setMemberCreds(null);
    setOwnerTab('dashboard');
    setView('landing');
  };

  const handleRefreshOwner = useCallback(async () => {
    if (session) await loadOwnerWorkspace(session);
  }, [session, loadOwnerWorkspace]);

  const handleCheckSuspensionStatus = useCallback(async () => {
    if (!supabase || !session) return;
    try {
      const { data: gymRow, error } = await supabase
        .from('gyms')
        .select('*')
        .eq('owner_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!gymRow) return;
      const latest = gymRow as Gym;
      if (latest.status === 'suspended') {
        setGym(latest);
        toast.info('Your gym account is still suspended.');
      } else {
        toast.success('Your gym account has been reactivated!');
        await loadOwnerWorkspace(session);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not verify gym status.');
    }
  }, [session, loadOwnerWorkspace, toast]);

  // Periodically & on focus check if an active owner's gym was suspended (or reactivated)
  useEffect(() => {
    if (!supabase || !session || isSuperAdmin || !gym) return;

    const checkStatus = async () => {
      if (!supabase || document.visibilityState !== 'visible') return;
      const { data, error } = await supabase
        .from('gyms')
        .select('*')
        .eq('id', gym.id)
        .maybeSingle();
      if (error || !data) return;
      const latest = data as Gym;
      if (latest.status === 'suspended' && gym.status !== 'suspended') {
        setGym(latest);
        setMembers([]);
        setTrainers([]);
        setPayments([]);
        setAttendance([]);
        setPaymentRequests([]);
        setPlatformSettings(null);
        setWorkoutPlans([]);
        toast.error('Your gym account has been suspended by the administrator.');
      } else if (latest.status !== 'suspended' && gym.status === 'suspended') {
        toast.success('Your gym account has been reactivated!');
        await loadOwnerWorkspace(session);
      }
    };

    const intervalId = window.setInterval(checkStatus, 15000);
    window.addEventListener('focus', checkStatus);
    document.addEventListener('visibilitychange', checkStatus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkStatus);
      document.removeEventListener('visibilitychange', checkStatus);
    };
  }, [session, isSuperAdmin, gym?.id, gym?.status, loadOwnerWorkspace, toast]);

  // Periodically & on focus check if a logged-in member's gym was suspended
  useEffect(() => {
    if (!supabase || view !== 'member' || !memberCreds) return;

    const checkMemberGym = async () => {
      if (!supabase || document.visibilityState !== 'visible') return;
      const { data, error } = await supabase.rpc('member_portal', {
        p_gym_code: memberCreds.gymCode,
        p_phone: memberCreds.phone,
      });
      if (error) return;
      const result = data as (MemberPortalData & { error?: string; suspended?: boolean }) | null;
      if (result?.suspended) {
        toast.error(result.error || 'This gym account has been suspended.');
        clearMemberSession();
      }
    };

    const intervalId = window.setInterval(checkMemberGym, 30000);
    window.addEventListener('focus', checkMemberGym);
    document.addEventListener('visibilitychange', checkMemberGym);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkMemberGym);
      document.removeEventListener('visibilitychange', checkMemberGym);
    };
  }, [view, memberCreds, clearMemberSession, toast]);

  const handleMemberRefresh = async () => {
    if (!supabase || !memberCreds) return;
    const { data, error } = await supabase.rpc('member_portal', {
      p_gym_code: memberCreds.gymCode,
      p_phone: memberCreds.phone,
    });
    if (error) {
      toast.error(error.message || 'Could not refresh member details.');
      return;
    }
    const result = data as (MemberPortalData & { error?: string; suspended?: boolean }) | null;
    if (!result || result.error) {
      toast.error(result?.error || 'Could not refresh member details.');
      if (result?.suspended) {
        clearMemberSession();
      }
      return;
    }
    setMemberPortalData(result);
    toast.success('Member details refreshed!');
  };

  const dueCount = useMemo(
    () => members.filter((m) => getDaysLeft(m.expiry_date) <= 3).length,
    [members]
  );

  const demoCount = useMemo(
    () => members.filter((m) => m.is_demo).length,
    [members]
  );

  if (booting) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center gap-4">
        <BrandLogo size="lg" />
        <Loader2 className="w-6 h-6 text-[#C6FF00] animate-spin" />
      </div>
    );
  }

  // Missing config or tables → Setup Screen
  if (schemaStatus && !schemaStatus.ok) {
    return <SetupScreen status={schemaStatus} onRetry={handleRetrySetup} />;
  }

  // Super Admin Panel
  if (session && isSuperAdmin) {
    return <SuperAdminPanel onLogout={handleLogout} />;
  }

  // Logged-in Gym Owner Panel
  if (session) {
    if (!gym && loadingOwnerData) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center gap-4">
          <BrandLogo size="lg" />
          <p className="text-sm text-white/55 flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-[#C6FF00] animate-spin" /> Loading your gym workspace...
          </p>
        </div>
      );
    }

    if (gym) {
      if (gym.status === 'suspended') {
        return (
          <SuspendedScreen
            gym={gym}
            onCheckStatus={handleCheckSuspensionStatus}
            onLogout={handleLogout}
          />
        );
      }

      return (
        <OwnerLayout
          gym={gym}
          activeTab={ownerTab}
          onTabChange={setOwnerTab}
          onLogout={handleLogout}
          dueCount={dueCount}
        >
          {ownerTab === 'dashboard' && (
            <DashboardView
              gym={gym}
              members={members}
              payments={payments}
              attendance={attendance}
              onTabChange={setOwnerTab}
              onRefresh={handleRefreshOwner}
            />
          )}
          {ownerTab === 'members' && (
            <MembersView
              gym={gym}
              members={members}
              trainers={trainers}
              workoutPlans={workoutPlans}
              payments={payments}
              attendance={attendance}
              onRefresh={handleRefreshOwner}
            />
          )}
          {ownerTab === 'fees' && (
            <FeesView gym={gym} members={members} onRefresh={handleRefreshOwner} />
          )}
          {ownerTab === 'checkin' && (
            <CheckInDesk
              gym={gym}
              members={members}
              onExit={() => setOwnerTab('dashboard')}
              onCheckedIn={handleRefreshOwner}
            />
          )}
          {ownerTab === 'trainers' && (
            <TrainersView gym={gym} trainers={trainers} members={members} onRefresh={handleRefreshOwner} />
          )}
          {ownerTab === 'workouts' && (
            <WorkoutPlansView gym={gym} workoutPlans={workoutPlans} onRefresh={handleRefreshOwner} />
          )}
          {ownerTab === 'reports' && <ReportsView members={members} payments={payments} />}
          {ownerTab === 'subscription' && (
            <SubscriptionView
              gym={gym}
              platformSettings={platformSettings}
              paymentRequests={paymentRequests}
              onRefresh={handleRefreshOwner}
            />
          )}
          {ownerTab === 'settings' && (
            <SettingsView gym={gym} demoCount={demoCount} onRefresh={handleRefreshOwner} />
          )}
        </OwnerLayout>
      );
    }
  }

  // Logged-in Member Portal (no Supabase auth required)
  if (view === 'member' && memberPortalData) {
    return (
      <MemberPortal
        data={memberPortalData}
        onRefresh={handleMemberRefresh}
        onLogout={clearMemberSession}
      />
    );
  }

  // Auth Page
  if (view === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        initialLoginTab={authTab}
        initialPlan={authPlan}
        onBack={() => setView('landing')}
        onAuthSuccess={() => setOwnerTab('dashboard')}
        onMemberLoginSuccess={(data, gymCode, phone) => {
          localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify({ gymCode, phone }));
          setMemberCreds({ gymCode, phone });
          setMemberPortalData(data);
          setView('member');
        }}
      />
    );
  }

  // Public Landing Page
  return (
    <LandingPage
      onStartTrial={(plan) => {
        setAuthPlan(plan || 'pro');
        setAuthMode('signup');
        setView('auth');
      }}
      onLogin={(tab) => {
        setAuthTab(tab || 'owner');
        setAuthMode('login');
        setView('auth');
      }}
    />
  );
};
