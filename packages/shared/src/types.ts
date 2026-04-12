export interface PTRaise {
  ticker: string;
  company_name: string;
  firm: string;
  analyst: string | null;
  old_pt: number | null;
  new_pt: number;
  pct_change: number | null;
  rating: string | null;
  market_cap_b: number | null;
  bucket: 1 | 2 | 3;
  sector: string | null;
  tags: string[];
  date: string; // YYYY-MM-DD
  source_url: string;
}

export interface CachedUpgrades {
  date: string;
  raises: PTRaise[];
  fetched_at: number; // Unix ms timestamp
}

export type MarketCapBucket = 1 | 2 | 3 | null;
