/**
 * PricePulse Scraper
 *
 * Primary:  Gurufocus news search per firm
 * Fallback: Benzinga analyst-ratings API (if BENZINGA_API_KEY is set)
 *
 * Market cap lookup: financialmodelingprep.com (if FMP_API_KEY is set)
 * or Yahoo Finance quote endpoint (free, no key needed).
 */

import { getBucketForMarketCap, BUCKET_FIRMS, getTagsForRaise } from "@pricepulse/shared";
import type { PTRaise } from "@pricepulse/shared";

// ─── Types ──────────────────────────────────────────────────────────────────

interface RawRaise {
  ticker: string;
  company_name: string;
  firm: string;
  analyst: string | null;
  old_pt: number;
  new_pt: number;
  rating: string;
  source_url: string;
}

// ─── Market cap + sector lookup ──────────────────────────────────────────────

interface ProfileData {
  marketCapB: number | null;
  sector: string | null;
}

async function getProfile(ticker: string): Promise<ProfileData> {
  // Try FMP first (returns both market cap + sector)
  if (process.env.FMP_API_KEY) {
    try {
      const url = `https://financialmodelingprep.com/api/v3/profile/${ticker}?apikey=${process.env.FMP_API_KEY}`;
      const res = await fetch(url, { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = (await res.json()) as Array<{
          mktCap?: number;
          sector?: string;
          industry?: string;
        }>;
        const profile = data[0];
        if (profile?.mktCap) {
          return {
            marketCapB: profile.mktCap / 1e9,
            sector: profile.sector ?? profile.industry ?? null,
          };
        }
      }
    } catch {
      // fall through to Yahoo
    }
  }

  // Yahoo Finance (free, no key — returns market cap only)
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = (await res.json()) as {
        chart?: {
          result?: Array<{
            meta?: { marketCap?: number };
          }>;
        };
      };
      const cap = json?.chart?.result?.[0]?.meta?.marketCap;
      if (cap) return { marketCapB: cap / 1e9, sector: null };
    }
  } catch {
    // ignore
  }

  return { marketCapB: null, sector: null };
}

// ─── Gurufocus scraper ───────────────────────────────────────────────────────

/**
 * Parse a single Gurufocus news item text into a RawRaise.
 * Expected pattern: "<Firm> raises <Company> (<TICKER>) price target from $X to $Y"
 * with optional rating suffix "| <Rating>"
 */
function parseGuruFocusItem(
  text: string,
  firm: string,
  url: string
): RawRaise | null {
  // Normalise
  const t = text.replace(/\s+/g, " ").trim();

  // Extract ticker: look for (TICKER) pattern
  const tickerMatch = t.match(/\(([A-Z]{1,5})\)/);
  if (!tickerMatch) return null;
  const ticker = tickerMatch[1];

  // Extract company name: text before the ticker paren
  // e.g. "Stifel raises Acme Corp (ACME) price target..."
  const companyMatch = t.match(
    new RegExp(`(?:raises|upgrades)\\s+(.+?)\\s+\\(${ticker}\\)`, "i")
  );
  const company_name = companyMatch ? companyMatch[1].trim() : ticker;

  // Extract old/new PT
  const ptMatch = t.match(
    /price target from \$([0-9.]+) to \$([0-9.]+)/i
  );
  if (!ptMatch) return null;
  const old_pt = parseFloat(ptMatch[1]);
  const new_pt = parseFloat(ptMatch[2]);
  if (new_pt <= old_pt) return null; // only raises

  // Extract rating
  const ratingMatch = t.match(/\|\s*(.+?)(?:\s*$)/);
  const rating = ratingMatch
    ? ratingMatch[1].trim()
    : "Buy";

  // Extract analyst
  const analystMatch = t.match(/analyst\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  const analyst = analystMatch ? analystMatch[1] : null;

  return { ticker, company_name, firm, analyst, old_pt, new_pt, rating, source_url: url };
}

async function scrapeGuruFocusForFirm(
  firm: string,
  dateStr: string
): Promise<RawRaise[]> {
  const raises: RawRaise[] = [];

  try {
    const query = encodeURIComponent(`"${firm}" "raises price target"`);
    const url = `https://www.gurufocus.com/news/index?q=${query}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) return raises;

    const html = await res.text();

    // Parse news items — Gurufocus lists articles in <a> tags or <li> elements
    // We look for lines containing "raises price target" and the date
    const lines = html.split("\n");

    for (const line of lines) {
      if (
        line.toLowerCase().includes("raises price target") &&
        line.toLowerCase().includes(firm.toLowerCase().split(" ")[0].toLowerCase())
      ) {
        // Try to extract href
        const hrefMatch = line.match(/href="([^"]+)"/);
        const articleUrl = hrefMatch
          ? `https://www.gurufocus.com${hrefMatch[1]}`
          : url;

        // Extract visible text
        const textMatch = line.replace(/<[^>]+>/g, " ").trim();
        if (textMatch) {
          const parsed = parseGuruFocusItem(textMatch, firm, articleUrl);
          if (parsed) raises.push(parsed);
        }
      }
    }
  } catch {
    // Scraping errors are non-fatal
  }

  return raises;
}

// ─── Benzinga API fallback ───────────────────────────────────────────────────

interface BenzingaRating {
  id: string;
  date: string;
  ticker: string;
  name: string;
  analyst: string;
  analyst_name: string;
  currency: string;
  exchange: string;
  rating_current: string;
  rating_prior: string;
  pt_current: string;
  pt_prior: string;
  action_company: string;
  action_pt: string;
  url: string;
  url_news: string;
}

interface BenzingaResponse {
  ratings: BenzingaRating[];
}

async function fetchBenzingaRaisings(dateStr: string): Promise<RawRaise[]> {
  if (!process.env.BENZINGA_API_KEY) return [];

  const allFirms = [
    ...BUCKET_FIRMS[1],
    ...BUCKET_FIRMS[2],
    ...BUCKET_FIRMS[3],
  ];

  const raises: RawRaise[] = [];

  try {
    const url = new URL("https://api.benzinga.com/api/v2.1/calendar/ratings");
    url.searchParams.set("token", process.env.BENZINGA_API_KEY);
    url.searchParams.set("parameters[date_from]", dateStr);
    url.searchParams.set("parameters[date_to]", dateStr);
    url.searchParams.set("parameters[action]", "Raises");
    url.searchParams.set("pageSize", "100");

    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) return raises;

    const data = (await res.json()) as BenzingaResponse;

    for (const r of data.ratings ?? []) {
      // Check if firm is in our watchlist
      const matchedFirm = allFirms.find((f) =>
        r.analyst.toLowerCase().includes(f.toLowerCase().split(" ")[0].toLowerCase())
      );
      if (!matchedFirm) continue;

      const old_pt = parseFloat(r.pt_prior);
      const new_pt = parseFloat(r.pt_current);
      if (!old_pt || !new_pt || new_pt <= old_pt) continue;

      raises.push({
        ticker: r.ticker,
        company_name: r.name,
        firm: matchedFirm,
        analyst: r.analyst_name || null,
        old_pt,
        new_pt,
        rating: r.rating_current || "Buy",
        source_url: r.url_news || r.url || "",
      });
    }
  } catch {
    // non-fatal
  }

  return raises;
}

// ─── Main scrape function ────────────────────────────────────────────────────

export interface ScrapeResult {
  raises: Omit<PTRaise, "id" | "created_at">[];
  errors: string[];
}

export async function scrapeRaises(dateStr: string): Promise<ScrapeResult> {
  const errors: string[] = [];
  let rawRaises: RawRaise[] = [];

  // Try Benzinga first (structured API, more reliable)
  if (process.env.BENZINGA_API_KEY) {
    const benzingaResults = await fetchBenzingaRaisings(dateStr);
    rawRaises.push(...benzingaResults);
  }

  // Supplement / fallback with Gurufocus scraping
  const allFirms = [
    ...BUCKET_FIRMS[1].map((f) => ({ firm: f, sourceBucket: 1 as const })),
    ...BUCKET_FIRMS[2].map((f) => ({ firm: f, sourceBucket: 2 as const })),
    ...BUCKET_FIRMS[3].map((f) => ({ firm: f, sourceBucket: 3 as const })),
  ];

  const guruResults = await Promise.allSettled(
    allFirms.map(({ firm }) => scrapeGuruFocusForFirm(firm, dateStr))
  );

  for (const result of guruResults) {
    if (result.status === "fulfilled") {
      rawRaises.push(...result.value);
    } else {
      errors.push(`Gurufocus scrape error: ${result.reason}`);
    }
  }

  // Deduplicate by ticker+firm
  const seen = new Set<string>();
  rawRaises = rawRaises.filter((r) => {
    const key = `${r.ticker}-${r.firm}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Enrich with market cap, sector, tags — and assign bucket
  const enriched = await Promise.allSettled(
    rawRaises.map(async (r): Promise<Omit<PTRaise, "id" | "created_at"> | null> => {
      const { marketCapB, sector } = await getProfile(r.ticker);
      if (marketCapB === null) return null;

      const bucket = getBucketForMarketCap(marketCapB);
      if (bucket === null) return null; // >$10B, out of scope

      const pct_change = ((r.new_pt - r.old_pt) / r.old_pt) * 100;
      const tags = getTagsForRaise(sector, r.company_name);

      return {
        ticker: r.ticker,
        company_name: r.company_name,
        firm: r.firm,
        analyst: r.analyst,
        old_pt: r.old_pt,
        new_pt: r.new_pt,
        pct_change: Math.round(pct_change * 10) / 10,
        rating: r.rating,
        market_cap_b: Math.round(marketCapB * 100) / 100,
        bucket,
        sector,
        tags,
        date: dateStr,
        source_url: r.source_url,
      };
    })
  );

  const raises = enriched
    .filter(
      (r): r is PromiseFulfilledResult<Omit<PTRaise, "id" | "created_at">> =>
        r.status === "fulfilled" && r.value !== null
    )
    .map((r) => r.value!);

  return { raises, errors };
}
