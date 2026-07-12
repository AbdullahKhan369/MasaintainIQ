-- ============================================
-- MaintainIQ — Migration for Phase 5-8
-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- (Run this AFTER the original supabase_schema.sql — it only adds one column,
-- it does not touch any existing table/data.)
-- ============================================

-- Technicians can switch themselves "on work" / "off work". When a new issue
-- is reported from the public asset page, only technicians with
-- available = true are candidates for auto-assignment.
alter table profiles add column if not exists available boolean not null default true;

-- Note: your RLS was already disabled per your own NEXT_STEPS.txt notes, so no
-- policy changes are needed for this to work right now. If you re-enable RLS
-- later, make sure the existing "user can update their own profile" policy
-- (auth.uid() = id) still covers updating this new column — it does, since
-- it's not column-restricted.
