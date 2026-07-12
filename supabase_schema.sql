-- ============================================
-- MaintainIQ — Supabase Database Schema
-- Run this ENTIRE file in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================

-- Enable UUID generator (usually already on in Supabase, safe to run again)
create extension if not exists "pgcrypto";

-- ============================================
-- 1. profiles table (extra info per user, linked to Supabase auth.users)
-- ============================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'technician' check (role in ('admin', 'technician')),
  created_at timestamp with time zone default now()
);

-- ============================================
-- 2. assets table
-- ============================================
create table assets (
  id uuid primary key default gen_random_uuid(),
  asset_code text unique not null,
  name text not null,
  category text,
  location text,
  condition text default 'Good' check (condition in ('Good', 'Fair', 'Poor')),
  status text default 'Operational' check (status in (
    'Operational', 'Issue Reported', 'Under Inspection',
    'Under Maintenance', 'Out of Service', 'Retired'
  )),
  last_service_date date,
  next_service_date date,
  created_at timestamp with time zone default now()
);

-- ============================================
-- 3. issues table
-- ============================================
create table issues (
  id uuid primary key default gen_random_uuid(),
  issue_number text unique not null,
  asset_id uuid not null references assets(id) on delete cascade,
  title text not null,
  description text not null,
  category text,
  priority text default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  status text default 'Reported' check (status in (
    'Reported', 'Assigned', 'Inspection Started', 'Maintenance In Progress',
    'Waiting for Parts', 'Resolved', 'Closed', 'Reopened'
  )),
  reporter_name text,
  assigned_to uuid references profiles(id),
  created_at timestamp with time zone default now()
);

-- ============================================
-- 4. maintenance_logs table
-- ============================================
create table maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references issues(id) on delete cascade,
  technician_id uuid references profiles(id),
  notes text not null,
  parts_used text,
  cost numeric default 0 check (cost >= 0),
  evidence_url text,
  created_at timestamp with time zone default now()
);

-- ============================================
-- 5. asset_history table
-- ============================================
create table asset_history (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id) on delete cascade,
  action text not null,
  actor text,
  related_issue_id uuid,
  created_at timestamp with time zone default now()
);

-- ============================================
-- 6. Row Level Security (RLS) — simple version for hackathon
-- ============================================

alter table profiles enable row level security;
alter table assets enable row level security;
alter table issues enable row level security;
alter table maintenance_logs enable row level security;
alter table asset_history enable row level security;

-- profiles: a user can read their own profile; logged-in users can read all profiles (needed for technician dropdown)
create policy "profiles are readable by logged in users"
  on profiles for select
  using (auth.role() = 'authenticated');

create policy "user can insert their own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "user can update their own profile"
  on profiles for update
  using (auth.uid() = id);

-- assets: public (anon) can read; only logged-in users can insert/update
create policy "assets are readable by everyone"
  on assets for select
  using (true);

create policy "logged in users can insert assets"
  on assets for insert
  with check (auth.role() = 'authenticated');

create policy "logged in users can update assets"
  on assets for update
  using (auth.role() = 'authenticated');

-- issues: public (anon) can read AND insert (public issue reporting); logged-in users can update
create policy "issues are readable by everyone"
  on issues for select
  using (true);

create policy "anyone can report an issue"
  on issues for insert
  with check (true);

create policy "logged in users can update issues"
  on issues for update
  using (auth.role() = 'authenticated');

-- maintenance_logs: only logged-in users can read/insert
create policy "logged in users can read maintenance logs"
  on maintenance_logs for select
  using (auth.role() = 'authenticated');

create policy "logged in users can insert maintenance logs"
  on maintenance_logs for insert
  with check (auth.role() = 'authenticated');

-- asset_history: public can read (safe activity log); logged-in users can insert
create policy "asset history is readable by everyone"
  on asset_history for select
  using (true);

create policy "logged in users can insert history"
  on asset_history for insert
  with check (auth.role() = 'authenticated');

-- ============================================
-- Done. Next: create 2 test users in Supabase Auth (Authentication -> Users -> Add User),
-- then insert matching rows in "profiles" table with role = 'admin' / 'technician'.
-- ============================================
