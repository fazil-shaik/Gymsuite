-- ============================================================
-- GymSuite — Complete Supabase Database & Storage Setup Script
-- Safe to run multiple times (idempotent)
-- Paste into Supabase SQL Editor and click "Run"
-- ============================================================

-- Extensions
create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. TABLES
-- ------------------------------------------------------------

create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade not null,
  owner_name text not null,
  gym_name text not null,
  city text not null default '',
  phone text not null default '',
  email text not null default '',
  plan text not null default 'basic' check (plan in ('basic', 'pro')),
  status text not null default 'trial' check (status in ('trial', 'active', 'expired', 'suspended')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  plan_ends_at timestamptz,
  gym_code text unique not null,
  logo_url text,
  plan_prices jsonb not null default '{"1 Month": 1000, "3 Months": 2700, "6 Months": 5000, "12 Months": 9000}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_gyms_owner_id on public.gyms(owner_id);
create index if not exists idx_gyms_gym_code on public.gyms(gym_code);

create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  phone text not null default '',
  speciality text not null default 'Strength & Conditioning',
  created_at timestamptz not null default now()
);

create index if not exists idx_trainers_gym_id on public.trainers(gym_id);

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  description text not null default '',
  days jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_plans_gym_id on public.workout_plans(gym_id);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  phone text not null,
  gender text not null default 'Male',
  age integer,
  plan text not null default '1 Month',
  fee numeric not null default 1000,
  start_date date not null default current_date,
  expiry_date date not null default (current_date + interval '1 month')::date,
  trainer_id uuid references public.trainers(id) on delete set null,
  workout_plan_id uuid references public.workout_plans(id) on delete set null,
  photo_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_members_gym_id on public.members(gym_id);
create index if not exists idx_members_phone on public.members(phone);
create index if not exists idx_members_expiry on public.members(expiry_date);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  member_id uuid references public.members(id) on delete cascade not null,
  receipt_no text not null,
  plan text not null,
  amount numeric not null default 0,
  mode text not null default 'UPI',
  paid_at timestamptz not null default now(),
  valid_till date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_gym_id on public.payments(gym_id);
create index if not exists idx_payments_member_id on public.payments(member_id);
create index if not exists idx_payments_paid_at on public.payments(paid_at);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  member_id uuid references public.members(id) on delete cascade not null,
  checked_in_at timestamptz not null default now(),
  is_demo boolean not null default false
);

create index if not exists idx_attendance_gym_id on public.attendance(gym_id);
create index if not exists idx_attendance_member_id on public.attendance(member_id);
create index if not exists idx_attendance_checked_in_at on public.attendance(checked_in_at);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  plan text not null check (plan in ('basic', 'pro')),
  amount numeric not null default 499,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_gym_id on public.payment_requests(gym_id);
create index if not exists idx_payment_requests_status on public.payment_requests(status);

create table if not exists public.platform_settings (
  id integer primary key check (id = 1),
  razorpay_link_499 text not null default '',
  razorpay_link_999 text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, razorpay_link_499, razorpay_link_999)
values (1, '', '')
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 2. SECURITY DEFINER HELPER FUNCTIONS
-- ------------------------------------------------------------

-- Preferred: set app_metadata.role = 'super_admin' for your admin account in Supabase Auth:
--   update auth.users
--   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"super_admin"}'::jsonb
--   where lower(email) = 'admin@gymdesk.in';
-- Fallback requires email_confirmed_at IS NOT NULL so unverified signups can never hijack Super Admin.
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin',
    false
  ) or exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and lower(u.email) = 'admin@gymdesk.in'
      and u.email_confirmed_at is not null
  );
$$;

grant execute on function public.is_super_admin() to anon, authenticated;

create or replace function public.owns_gym(p_gym_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.gyms
    where id = p_gym_id
      and owner_id = auth.uid()
  );
$$;

grant execute on function public.owns_gym(uuid) to authenticated;

create or replace function public.owns_active_gym(p_gym_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.gyms
    where id = p_gym_id
      and owner_id = auth.uid()
      and status <> 'suspended'
  );
$$;

grant execute on function public.owns_active_gym(uuid) to authenticated;

create or replace function public.protect_gym_insert_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' and not public.is_super_admin() then
    -- Prevent gym owners from forging active subscriptions or extended trials on signup
    new.status := 'trial';
    new.plan_ends_at := null;
    new.trial_ends_at := now() + interval '14 days';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_gym_insert_fields on public.gyms;
create trigger trg_protect_gym_insert_fields
  before insert on public.gyms
  for each row
  execute function public.protect_gym_insert_fields();

create or replace function public.protect_gym_admin_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' and not public.is_super_admin() then
    if old.status = 'suspended' then
      raise exception 'This gym account is suspended and cannot be modified.';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Gym ownership cannot be changed directly.';
    end if;
    if new.status is distinct from old.status
       or new.plan is distinct from old.plan
       or new.plan_ends_at is distinct from old.plan_ends_at
       or new.trial_ends_at is distinct from old.trial_ends_at then
      raise exception 'Only the Super Admin can change gym status or subscription fields.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_gym_admin_fields on public.gyms;
create trigger trg_protect_gym_admin_fields
  before update on public.gyms
  for each row
  execute function public.protect_gym_admin_fields();

create or replace function public.enforce_member_gym_refs()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.trainer_id is not null and not exists (
    select 1 from public.trainers where id = new.trainer_id and gym_id = new.gym_id
  ) then
    raise exception 'Assigned trainer does not belong to this gym.';
  end if;
  if new.workout_plan_id is not null and not exists (
    select 1 from public.workout_plans where id = new.workout_plan_id and gym_id = new.gym_id
  ) then
    raise exception 'Assigned workout plan does not belong to this gym.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_member_gym_refs on public.members;
create trigger trg_enforce_member_gym_refs
  before insert or update on public.members
  for each row
  execute function public.enforce_member_gym_refs();

create or replace function public.enforce_member_child_gym_ref()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.members where id = new.member_id and gym_id = new.gym_id
  ) then
    raise exception 'Referenced member does not belong to this gym.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_payment_gym_ref on public.payments;
create trigger trg_enforce_payment_gym_ref
  before insert or update on public.payments
  for each row
  execute function public.enforce_member_child_gym_ref();

drop trigger if exists trg_enforce_attendance_gym_ref on public.attendance;
create trigger trg_enforce_attendance_gym_ref
  before insert or update on public.attendance
  for each row
  execute function public.enforce_member_child_gym_ref();

create or replace function public.owns_storage_gym_folder(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_folder text;
begin
  v_folder := split_part(coalesce(p_object_name, ''), '/', 1);
  if v_folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.owns_active_gym(v_folder::uuid);
end;
$$;

grant execute on function public.owns_storage_gym_folder(text) to authenticated;

-- ------------------------------------------------------------
-- 3. MEMBER PORTAL RPC (NO AUTH ACCOUNT REQUIRED)
-- ------------------------------------------------------------

create or replace function public.member_portal(p_gym_code text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gym record;
  v_member record;
  v_trainer jsonb;
  v_workout_plan jsonb;
  v_payments jsonb;
  v_attendance jsonb;
  v_clean_phone text;
  v_month_start timestamptz;
begin
  v_clean_phone := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);

  if length(v_clean_phone) < 10 or trim(coalesce(p_gym_code, '')) = '' then
    return jsonb_build_object(
      'error', 'Please enter a valid Gym Code and 10-digit mobile number.'
    );
  end if;

  select id, gym_name, owner_name, city, phone, logo_url, gym_code, plan_prices, status
    into v_gym
  from public.gyms
  where upper(gym_code) = upper(trim(p_gym_code))
  limit 1;

  if not found then
    return jsonb_build_object(
      'error', 'No gym found with that Gym Code. Please ask your gym owner.'
    );
  end if;

  if v_gym.status = 'suspended' then
    return jsonb_build_object(
      'error', 'This gym account has been suspended by the administrator. Please contact your gym owner.',
      'suspended', true
    );
  end if;

  select *
    into v_member
  from public.members
  where gym_id = v_gym.id
    and right(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), 10) = v_clean_phone
  order by created_at desc
  limit 1;

  if not found then
    return jsonb_build_object(
      'error', 'Mobile number not registered at ' || v_gym.gym_name || '.'
    );
  end if;

  if v_member.trainer_id is not null then
    select to_jsonb(t) into v_trainer
    from (
      select id, name, phone, speciality
      from public.trainers
      where id = v_member.trainer_id
        and gym_id = v_gym.id
    ) t;
  end if;

  if v_member.workout_plan_id is not null then
    select to_jsonb(wp) into v_workout_plan
    from (
      select id, name, description, days
      from public.workout_plans
      where id = v_member.workout_plan_id
        and gym_id = v_gym.id
    ) wp;
  end if;

  select coalesce(jsonb_agg(to_jsonb(p) order by p.paid_at desc), '[]'::jsonb)
    into v_payments
  from (
    select id, receipt_no, plan, amount, mode, paid_at, valid_till
    from public.payments
    where member_id = v_member.id
      and gym_id = v_gym.id
    order by paid_at desc
    limit 24
  ) p;

  v_month_start := date_trunc('month', now());

  select coalesce(jsonb_agg(to_jsonb(a) order by a.checked_in_at asc), '[]'::jsonb)
    into v_attendance
  from (
    select id, checked_in_at
    from public.attendance
    where member_id = v_member.id
      and gym_id = v_gym.id
      and checked_in_at >= v_month_start
    order by checked_in_at asc
  ) a;

  return jsonb_build_object(
    'member', jsonb_build_object(
      'id', v_member.id,
      'name', v_member.name,
      'phone', v_member.phone,
      'gender', v_member.gender,
      'age', v_member.age,
      'plan', v_member.plan,
      'fee', v_member.fee,
      'start_date', v_member.start_date,
      'expiry_date', v_member.expiry_date,
      'photo_url', v_member.photo_url
    ),
    'gym', jsonb_build_object(
      'id', v_gym.id,
      'gym_name', v_gym.gym_name,
      'owner_name', v_gym.owner_name,
      'city', v_gym.city,
      'phone', v_gym.phone,
      'logo_url', v_gym.logo_url,
      'gym_code', v_gym.gym_code,
      'plan_prices', v_gym.plan_prices
    ),
    'trainer', v_trainer,
    'workout_plan', v_workout_plan,
    'payments', v_payments,
    'attendance', v_attendance
  );
end;
$$;

grant execute on function public.member_portal(text, text) to anon, authenticated;

-- ------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------

alter table public.gyms enable row level security;
alter table public.trainers enable row level security;
alter table public.workout_plans enable row level security;
alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.payment_requests enable row level security;
alter table public.platform_settings enable row level security;

-- gyms policies
drop policy if exists "gyms_select_policy" on public.gyms;
create policy "gyms_select_policy" on public.gyms
  for select to authenticated
  using (owner_id = auth.uid() or public.is_super_admin());

drop policy if exists "gyms_insert_policy" on public.gyms;
create policy "gyms_insert_policy" on public.gyms
  for insert to authenticated
  with check (owner_id = auth.uid() or public.is_super_admin());

drop policy if exists "gyms_update_policy" on public.gyms;
create policy "gyms_update_policy" on public.gyms
  for update to authenticated
  using ((owner_id = auth.uid() and status <> 'suspended') or public.is_super_admin())
  with check ((owner_id = auth.uid() and status <> 'suspended') or public.is_super_admin());

drop policy if exists "gyms_delete_policy" on public.gyms;
create policy "gyms_delete_policy" on public.gyms
  for delete to authenticated
  using ((owner_id = auth.uid() and status <> 'suspended') or public.is_super_admin());

-- trainers policies
drop policy if exists "trainers_all_policy" on public.trainers;
create policy "trainers_all_policy" on public.trainers
  for all to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin())
  with check (public.owns_active_gym(gym_id) or public.is_super_admin());

-- workout_plans policies
drop policy if exists "workout_plans_all_policy" on public.workout_plans;
create policy "workout_plans_all_policy" on public.workout_plans
  for all to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin())
  with check (public.owns_active_gym(gym_id) or public.is_super_admin());

-- members policies
drop policy if exists "members_all_policy" on public.members;
create policy "members_all_policy" on public.members
  for all to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin())
  with check (public.owns_active_gym(gym_id) or public.is_super_admin());

-- payments policies
drop policy if exists "payments_all_policy" on public.payments;
create policy "payments_all_policy" on public.payments
  for all to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin())
  with check (public.owns_active_gym(gym_id) or public.is_super_admin());

-- attendance policies
drop policy if exists "attendance_all_policy" on public.attendance;
create policy "attendance_all_policy" on public.attendance
  for all to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin())
  with check (public.owns_active_gym(gym_id) or public.is_super_admin());

-- payment_requests policies (owners can only submit pending requests; only Super Admin can approve/reject/delete)
drop policy if exists "payment_requests_all_policy" on public.payment_requests;
drop policy if exists "payment_requests_select_policy" on public.payment_requests;
drop policy if exists "payment_requests_insert_policy" on public.payment_requests;
drop policy if exists "payment_requests_update_policy" on public.payment_requests;
drop policy if exists "payment_requests_delete_policy" on public.payment_requests;

create policy "payment_requests_select_policy" on public.payment_requests
  for select to authenticated
  using (public.owns_active_gym(gym_id) or public.is_super_admin());

create policy "payment_requests_insert_policy" on public.payment_requests
  for insert to authenticated
  with check (
    public.is_super_admin()
    or (
      public.owns_active_gym(gym_id)
      and status = 'pending'
      and amount = case plan when 'pro' then 999 else 499 end
    )
  );

create policy "payment_requests_update_policy" on public.payment_requests
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "payment_requests_delete_policy" on public.payment_requests
  for delete to authenticated
  using (public.is_super_admin());

-- platform_settings policies
drop policy if exists "platform_settings_select_policy" on public.platform_settings;
create policy "platform_settings_select_policy" on public.platform_settings
  for select to authenticated
  using (true);

drop policy if exists "platform_settings_write_policy" on public.platform_settings;
create policy "platform_settings_write_policy" on public.platform_settings
  for insert to authenticated
  with check (public.is_super_admin());

drop policy if exists "platform_settings_update_policy" on public.platform_settings;
create policy "platform_settings_update_policy" on public.platform_settings
  for update to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "platform_settings_delete_policy" on public.platform_settings;
create policy "platform_settings_delete_policy" on public.platform_settings
  for delete to authenticated
  using (public.is_super_admin());

-- ------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET ("gym-media")
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gym-media',
  'gym-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "gym_media_public_read" on storage.objects;
create policy "gym_media_public_read" on storage.objects
  for select
  using (bucket_id = 'gym-media');

drop policy if exists "gym_media_auth_insert" on storage.objects;
create policy "gym_media_auth_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'gym-media'
    and (public.owns_storage_gym_folder(name) or public.is_super_admin())
  );

drop policy if exists "gym_media_auth_update" on storage.objects;
create policy "gym_media_auth_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'gym-media'
    and (public.owns_storage_gym_folder(name) or public.is_super_admin())
  )
  with check (
    bucket_id = 'gym-media'
    and (public.owns_storage_gym_folder(name) or public.is_super_admin())
  );

drop policy if exists "gym_media_auth_delete" on storage.objects;
create policy "gym_media_auth_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'gym-media'
    and (public.owns_storage_gym_folder(name) or public.is_super_admin())
  );

-- ------------------------------------------------------------
-- 6. GRANTS
-- ------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.platform_settings to authenticated;
