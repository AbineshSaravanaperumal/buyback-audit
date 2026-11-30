-- supabase/migrations/20231130_initialize.sql
-- Create audits table
create table public.audits (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null,
  created_at timestamp with time zone default now(),
  goal text,
  strengths text,
  income numeric,
  lookback_days integer,
  stats jsonb,
  blocks jsonb,
  report_md text,
  share_slug text unique,
  is_public boolean default false
);

-- Enable Row Level Security
alter table public.audits enable row level security;

-- Policy: users can insert/select/update/delete their own rows
create policy "Allow user access to own audits"
  on public.audits
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policy: public read access for shared audits
create policy "Public read shared audits"
  on public.audits
  for select
  using (is_public = true);
