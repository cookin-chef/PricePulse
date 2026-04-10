// ─── Database row types ────────────────────────────────────────────────────

export interface Subscriber {
  id: string;
  email: string;
  push_token: string | null;
  buckets_selected: number[];
  active: boolean;
  created_at: string;
  unsubscribe_token: string;
}

export interface PTRaise {
  id: string;
  ticker: string;
  company_name: string;
  firm: string;
  analyst: string | null;
  old_pt: number;
  new_pt: number;
  pct_change: number;
  rating: string;
  market_cap_b: number;
  bucket: 1 | 2 | 3;
  date: string;
  source_url: string;
  created_at: string;
}

export interface DigestLog {
  id: string;
  date: string;
  total_raises: number;
  emails_sent: number;
  created_at: string;
}

// ─── API request / response shapes ─────────────────────────────────────────

export interface SubscribeRequest {
  email: string;
  name?: string;
  buckets_selected?: number[];
}

export interface SubscribeResponse {
  success: boolean;
  message: string;
}

export interface RaisesResponse {
  raises: PTRaise[];
  date: string;
  buckets: {
    1: PTRaise[];
    2: PTRaise[];
    3: PTRaise[];
  };
}

export interface ScrapeResponse {
  success: boolean;
  count: number;
  raises: PTRaise[];
  errors: string[];
}

export interface DigestResponse {
  success: boolean;
  emails_sent: number;
  date: string;
}

// ─── Firm watchlist config ──────────────────────────────────────────────────

export const BUCKET_FIRMS: Record<1 | 2 | 3, string[]> = {
  1: [
    "Canaccord Genuity",
    "H.C. Wainwright",
    "Needham",
    "B. Riley",
    "Lake Street Capital",
  ],
  2: [
    "Piper Sandler",
    "Stifel",
    "Raymond James",
    "Oppenheimer",
    "William Blair",
  ],
  3: [
    "Jefferies",
    "TD Cowen",
    "RBC Capital",
    "Truist Securities",
    "Baird",
  ],
};

export const BUCKET_LABELS: Record<1 | 2 | 3, string> = {
  1: "Sub $2B Market Cap",
  2: "$2B–$5B Market Cap",
  3: "$5B–$10B Market Cap",
};

export const BUCKET_RANGES: Record<1 | 2 | 3, { min: number; max: number }> = {
  1: { min: 0, max: 2 },
  2: { min: 2, max: 5 },
  3: { min: 5, max: 10 },
};

// ─── Helpers ────────────────────────────────────────────────────────────────

export function getBucketForMarketCap(marketCapB: number): 1 | 2 | 3 | null {
  if (marketCapB < 2) return 1;
  if (marketCapB < 5) return 2;
  if (marketCapB <= 10) return 3;
  return null;
}

export function formatPctChange(pct: number): string {
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export function formatMarketCap(marketCapB: number): string {
  if (marketCapB >= 1) return `$${marketCapB.toFixed(1)}B`;
  return `$${(marketCapB * 1000).toFixed(0)}M`;
}
