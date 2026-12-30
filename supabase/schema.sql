-- Pocket Billing AI by HYNOX — Complete Supabase (PostgreSQL) Schema
-- Run this entire script once in the Supabase Dashboard:
--   SQL Editor -> New query -> Paste -> Run
--
-- Security model:
-- All tables have Row Level Security (RLS) enabled with NO anon/public policies.
-- Every read and write goes through Next.js server API routes (/api/**) using
-- SUPABASE_SERVICE_ROLE_KEY, with HttpOnly session cookies and strict role/tenant checks.

create table if not exists public.platform (
  id integer primary key check (id = 1),
  plans jsonb not null default '[]'::jsonb,
  revision integer not null default 0,
  pricing_version integer not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.platform (id, plans, revision, pricing_version)
values (1, '[]'::jsonb, 0, 0)
on conflict (id) do nothing;

create table if not exists public.vendors (
  id text primary key,
  name text not null,
  type text not null,
  created_at timestamptz not null default now(),
  meta jsonb not null default '{}'::jsonb,
  data jsonb not null default '{}'::jsonb,
  revision integer not null default 0
);

create table if not exists public.users (
  id text primary key,
  login text not null unique,
  display_name text not null,
  email text,
  role text not null check (role in ('vendor', 'admin')),
  vendor_id text references public.vendors(id) on delete cascade,
  password_hash text not null,
  must_change boolean not null default false,
  staff_role text check (staff_role is null or staff_role in ('waiter', 'chef')),
  staff_active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((role = 'admin' and vendor_id is null) or (role = 'vendor' and vendor_id is not null))
);

create index if not exists idx_users_vendor_id on public.users (vendor_id);

create table if not exists public.sessions (
  token_hash text primary key,
  user_id text not null references public.users(id) on delete cascade,
  expires_at bigint not null
);

create index if not exists idx_sessions_expiry on public.sessions (expires_at);
create index if not exists idx_sessions_user_id on public.sessions (user_id);

create table if not exists public.enquiries (
  id text primary key,
  name text not null,
  business_name text not null,
  mobile text not null,
  business_type text not null,
  email text,
  contact_method text not null default 'phone' check (contact_method in ('whatsapp', 'phone', 'email')),
  created_at timestamptz not null default now(),
  status text not null default 'New',
  country text not null default 'IN'
);

create index if not exists idx_enquiries_created_at on public.enquiries (created_at desc);

create table if not exists public.affiliates (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  referral_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.affiliate_sessions (
  token_hash text primary key,
  affiliate_id text not null references public.affiliates(id) on delete cascade,
  expires_at bigint not null
);

create index if not exists idx_affiliate_sessions_expiry on public.affiliate_sessions (expires_at);

create table if not exists public.affiliate_payouts (
  affiliate_id text not null references public.affiliates(id) on delete restrict,
  vendor_id text not null references public.vendors(id) on delete restrict,
  month text not null,
  fee bigint not null check (fee > 0),
  currency text not null,
  commission bigint not null check (commission > 0),
  reference text not null,
  paid_at timestamptz not null default now(),
  admin_id text not null,
  primary key (vendor_id, month)
);

-- Enable Row Level Security on every table (default-deny for anon/authenticated keys).
-- Next.js server routes access these tables exclusively with SUPABASE_SERVICE_ROLE_KEY.
alter table public.platform enable row level security;
alter table public.vendors enable row level security;
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.enquiries enable row level security;
alter table public.affiliates enable row level security;
alter table public.affiliate_sessions enable row level security;
alter table public.affiliate_payouts enable row level security;

-- Explicit grants for service_role (required on Supabase projects where default
-- privileges on public schema tables are not automatically granted to service_role).
grant usage on schema public to service_role;
grant all privileges on table
  public.platform,
  public.vendors,
  public.users,
  public.sessions,
  public.enquiries,
  public.affiliates,
  public.affiliate_sessions,
  public.affiliate_payouts
to service_role;

revoke all privileges on table
  public.platform,
  public.vendors,
  public.users,
  public.sessions,
  public.enquiries,
  public.affiliates,
  public.affiliate_sessions,
  public.affiliate_payouts
from anon, authenticated;
