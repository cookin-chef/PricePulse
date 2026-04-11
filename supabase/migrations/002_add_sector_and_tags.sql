-- Migration 002: add sector + tags to pt_raises
-- Supports interest-based filtering without requiring a user account

alter table pt_raises
  add column if not exists sector text,
  add column if not exists tags text[] not null default '{}';

-- Index for fast tag-based filtering
create index if not exists idx_pt_raises_tags
  on pt_raises using gin (tags);

-- Index for sector filtering
create index if not exists idx_pt_raises_sector
  on pt_raises (sector) where sector is not null;

comment on column pt_raises.sector is
  'Yahoo Finance / FMP industry sector string (e.g. "Technology", "Healthcare")';

comment on column pt_raises.tags is
  'Array of PricePulse interest category IDs (e.g. {ai, semiconductors, cloud})';
