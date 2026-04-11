-- PricePulse initial schema
-- Run this in your Supabase SQL editor or via `supabase db push`

-- ─── Enable UUID extension ────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── Subscribers ─────────────────────────────────────────────────────────────

create table if not exists subscribers (
  id                uuid primary key default gen_random_uuid(),
  email             text not null unique,
  push_token        text,
  buckets_selected  int[] not null default '{1,2,3}',
  active            boolean not null default true,
  unsubscribe_token uuid not null default gen_random_uuid(),
  created_at        timestamptz not null default now()
);

-- Index for unsubscribe token lookups
create index if not exists idx_subscribers_unsubscribe_token
  on subscribers (unsubscribe_token);

-- Index for active subscriber queries
create index if not exists idx_subscribers_active
  on subscribers (active) where active = true;

-- ─── Price Target Raises ──────────────────────────────────────────────────────

create table if not exists pt_raises (
  id             uuid primary key default gen_random_uuid(),
  ticker         text not null,
  company_name   text not null,
  firm           text not null,
  analyst        text,
  old_pt         numeric(10,2) not null,
  new_pt         numeric(10,2) not null,
  pct_change     numeric(8,2) not null,
  rating         text not null default 'Buy',
  market_cap_b   numeric(12,2) not null,
  bucket         smallint not null check (bucket in (1, 2, 3)),
  date           date not null,
  source_url     text not null default '',
  created_at     timestamptz not null default now(),

  -- Prevent duplicate ticker+firm on same date
  unique (ticker, firm, date)
);

create index if not exists idx_pt_raises_date
  on pt_raises (date desc);

create index if not exists idx_pt_raises_bucket_date
  on pt_raises (bucket, date desc);

-- ─── Digest Log ───────────────────────────────────────────────────────────────

create table if not exists digest_log (
  id             uuid primary key default gen_random_uuid(),
  date           date not null unique,
  total_raises   int not null default 0,
  emails_sent    int not null default 0,
  created_at     timestamptz not null default now()
);

create index if not exists idx_digest_log_date
  on digest_log (date desc);

-- ─── Row Level Security ───────────────────────────────────────────────────────
-- Service role bypasses RLS; anon key gets read-only access to pt_raises

alter table pt_raises enable row level security;
alter table subscribers enable row level security;
alter table digest_log enable row level security;

-- pt_raises: anyone can read (for the public archive page + iOS app)
create policy "Public read pt_raises"
  on pt_raises for select
  using (true);

-- subscribers: only service role can read/write (enforced server-side)
create policy "Service role only subscribers"
  on subscribers for all
  using (auth.role() = 'service_role');

-- digest_log: public read
create policy "Public read digest_log"
  on digest_log for select
  using (true);

create policy "Service role only digest_log write"
  on digest_log for insert
  using (auth.role() = 'service_role');
