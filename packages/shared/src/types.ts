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
  sector: string | null;
  tags: string[];
  date: string;
  source_url: string;
  created_at: string;
}

// ─── Interest categories ─────────────────────────────────────────────────────

export interface InterestCategory {
  id: string;
  label: string;
  emoji: string;
  /** accent hex (used for card border/bg tint) */
  color: string;
  /** Yahoo Finance / FMP sector names that map to this category */
  sectors: string[];
  /** Additional keyword matches against company_name */
  keywords: string[];
}

export const INTEREST_CATEGORIES: InterestCategory[] = [
  {
    id: "ai",
    label: "Artificial Intelligence",
    emoji: "🤖",
    color: "#6366F1",
    sectors: ["Technology"],
    keywords: ["artificial intelligence", "AI", "machine learning", "LLM", "generative"],
  },
  {
    id: "ai-infra",
    label: "AI Infrastructure",
    emoji: "⚡",
    color: "#F59E0B",
    sectors: ["Technology"],
    keywords: ["data center", "GPU", "NVIDIA", "cloud infrastructure", "HPC", "inference"],
  },
  {
    id: "healthcare",
    label: "Healthcare",
    emoji: "🏥",
    color: "#EF4444",
    sectors: ["Healthcare", "Health Care"],
    keywords: ["hospital", "medical device", "diagnostic", "health system"],
  },
  {
    id: "biotech",
    label: "Biotech & Pharma",
    emoji: "🧬",
    color: "#8B5CF6",
    sectors: ["Biotechnology", "Pharmaceuticals"],
    keywords: ["biotech", "biopharmaceutical", "genomic", "gene therapy", "clinical"],
  },
  {
    id: "space",
    label: "Space & Aerospace",
    emoji: "🚀",
    color: "#64748B",
    sectors: ["Aerospace", "Defense"],
    keywords: ["space", "satellite", "launch", "rocket", "orbital"],
  },
  {
    id: "energy",
    label: "Energy & Oil",
    emoji: "🛢️",
    color: "#92400E",
    sectors: ["Energy", "Oil & Gas"],
    keywords: ["energy", "oil", "gas", "petroleum", "upstream", "midstream", "LNG"],
  },
  {
    id: "clean-energy",
    label: "Clean Energy",
    emoji: "☀️",
    color: "#22C55E",
    sectors: ["Utilities", "Renewable Energy"],
    keywords: ["solar", "wind", "renewable", "EV", "battery", "hydrogen", "clean energy"],
  },
  {
    id: "defense",
    label: "Defense",
    emoji: "🛡️",
    color: "#94A3B8",
    sectors: ["Defense", "Aerospace & Defense"],
    keywords: ["defense", "military", "government contract", "missile", "radar"],
  },
  {
    id: "drone",
    label: "Drones & Robotics",
    emoji: "🚁",
    color: "#06B6D4",
    sectors: ["Industrials", "Technology"],
    keywords: ["drone", "UAV", "unmanned", "robotics", "autonomous", "automation"],
  },
  {
    id: "semiconductors",
    label: "Semiconductors",
    emoji: "💾",
    color: "#F97316",
    sectors: ["Semiconductors", "Technology"],
    keywords: ["semiconductor", "chip", "wafer", "fab", "foundry", "DRAM", "flash"],
  },
  {
    id: "cloud",
    label: "Cloud & SaaS",
    emoji: "☁️",
    color: "#3B82F6",
    sectors: ["Software", "Technology"],
    keywords: ["cloud", "SaaS", "software platform", "subscription software"],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity",
    emoji: "🔐",
    color: "#EC4899",
    sectors: ["Technology", "Software"],
    keywords: ["cybersecurity", "security platform", "threat detection", "endpoint", "SIEM", "XDR"],
  },
  {
    id: "fintech",
    label: "Fintech",
    emoji: "💳",
    color: "#10B981",
    sectors: ["Financial Services", "Technology"],
    keywords: ["fintech", "payments", "digital banking", "neobank", "insurtech", "lending"],
  },
  {
    id: "ecommerce",
    label: "E-Commerce & Retail",
    emoji: "🛒",
    color: "#F59E0B",
    sectors: ["Consumer Cyclical", "Retail"],
    keywords: ["e-commerce", "marketplace", "retail tech", "DTC", "direct-to-consumer"],
  },
];

/** Returns matching interest category IDs for a given pt_raise's sector + company name */
export function getTagsForRaise(
  sector: string | null,
  companyName: string
): string[] {
  const name = companyName.toLowerCase();
  const sec = (sector ?? "").toLowerCase();

  return INTEREST_CATEGORIES.filter((cat) => {
    const sectorMatch = cat.sectors.some((s) =>
      sec.includes(s.toLowerCase())
    );
    const keywordMatch = cat.keywords.some((kw) =>
      name.includes(kw.toLowerCase())
    );
    return sectorMatch || keywordMatch;
  }).map((cat) => cat.id);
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
