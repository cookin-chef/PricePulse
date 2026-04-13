import type { PTRaise } from '@pricepulse/shared';
import { normalizeFirmName, matchCategories } from '@pricepulse/shared';
import { batchGetMarketCapBuckets } from './market-cap';

// ---------------------------------------------------------------------------
// FMP API types
// ---------------------------------------------------------------------------

interface FMPPriceTarget {
  symbol: string;
  publishedDate: string; // "YYYY-MM-DD HH:MM:SS"
  newsURL: string;
  newsTitle: string;
  analystName: string;
  priceTarget: number;
  adjPriceTarget: number;
  priceWhenPosted: number;
  newsPublisher: string;
  newsBaseURL: string;
  analystCompany: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parse old price target from headlines like "… to $22 from $15 …" */
function parseOldPT(title: string): number | null {
  const m = title.match(/\bfrom\s+\$?([\d,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const n = parseFloat(m[1].replace(/,/g, ''));
  return isNaN(n) ? null : n;
}

/** Parse rating from title */
function parseRating(title: string): string | null {
  const m = title.match(
    /\b(buy|strong buy|overweight|outperform|accumulate|hold|neutral|market perform|underweight|sell|underperform)\b/i,
  );
  return m ? m[1] : null;
}

/** Fetch one page from the FMP price-target RSS feed. Returns empty array on error. */
async function fetchFMPPage(apiKey: string, page: number): Promise<FMPPriceTarget[]> {
  const url = `https://financialmodelingprep.com/stable/price-target-latest-news?page=${page}&apikey=${apiKey}`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      console.warn(`[scraper] FMP page ${page} returned HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      console.warn(`[scraper] FMP page ${page} returned non-array:`, typeof data);
      return [];
    }
    return data as FMPPriceTarget[];
  } catch (e) {
    console.warn(`[scraper] FMP page ${page} fetch error:`, e);
    return [];
  }
}

/** Extract YYYY-MM-DD from "YYYY-MM-DD HH:MM:SS" or ISO string */
function extractDate(publishedDate: string): string {
  return publishedDate.slice(0, 10);
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function runScraper(date: string): Promise<PTRaise[]> {
  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey) {
    console.error('[scraper] FMP_API_KEY environment variable is not set');
    return [];
  }

  console.log(`[scraper] Running FMP scraper for ${date}`);

  // Paginate FMP results (newest first) until we go past our target date.
  // Typically 50–100 entries/page; we allow up to 20 pages (safety limit).
  const MAX_PAGES = 20;
  const allMatching: FMPPriceTarget[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const items = await fetchFMPPage(apiKey, page);
    if (items.length === 0) break;

    let foundAny = false;
    let allOlder = true;

    for (const item of items) {
      const itemDate = extractDate(item.publishedDate);
      if (itemDate === date) {
        foundAny = true;
        allOlder = false;
        allMatching.push(item);
      } else if (itemDate > date) {
        // Item is newer than target date — keep paginating
        allOlder = false;
      }
      // itemDate < date means older — still check rest of page
    }

    // If every item on this page is older than target date, we've gone past it
    if (allOlder && !foundAny) break;

    // If we didn't find anything and items are already all ≥ date, keep going
    // (we might be on a day with heavy volume and haven't reached date yet)
  }

  console.log(`[scraper] ${allMatching.length} FMP items on ${date}`);

  // Deduplicate by ticker + firm
  const seen = new Set<string>();
  const candidates: FMPPriceTarget[] = [];
  for (const item of allMatching) {
    const key = `${item.symbol.toUpperCase()}:${item.analystCompany}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(item);
    }
  }

  console.log(`[scraper] ${candidates.length} unique candidates after dedup`);

  // Filter to our watched firms
  const firmMatched = candidates.filter((item) => normalizeFirmName(item.analystCompany) !== null);
  console.log(`[scraper] ${firmMatched.length} candidates from watched firms`);

  if (firmMatched.length === 0) return [];

  // Batch market-cap bucket lookup
  const tickers = Array.from(new Set(firmMatched.map((i) => i.symbol.toUpperCase())));
  const bucketMap = await batchGetMarketCapBuckets(tickers);

  const raises: PTRaise[] = [];

  for (const item of firmMatched) {
    const ticker = item.symbol.toUpperCase();
    const firmConfig = normalizeFirmName(item.analystCompany);
    if (!firmConfig) continue;

    const bucket = bucketMap.get(ticker);
    if (!bucket) continue; // market cap out of range (>$10B) or lookup failed

    // Firm bucket must match stock's market-cap bucket
    if (firmConfig.bucket !== bucket) continue;

    const new_pt = item.priceTarget;
    if (!new_pt || new_pt <= 0) continue;

    const old_pt = parseOldPT(item.newsTitle);
    const pct_change =
      old_pt != null && old_pt > 0
        ? Math.round(((new_pt - old_pt) / old_pt) * 1000) / 10
        : null;

    // Only include genuine raises (new > old, or no old PT found)
    if (old_pt !== null && new_pt <= old_pt) continue;

    const companyName = ticker; // FMP doesn't return company name in this endpoint

    raises.push({
      ticker,
      company_name: companyName,
      firm: firmConfig.name,
      analyst: item.analystName || null,
      old_pt,
      new_pt,
      pct_change,
      rating: parseRating(item.newsTitle),
      market_cap_b: null,
      bucket,
      sector: null,
      tags: matchCategories(companyName, null),
      date,
      source_url: item.newsURL,
    });
  }

  raises.sort((a, b) => (b.pct_change ?? 0) - (a.pct_change ?? 0));
  console.log(`[scraper] ${raises.length} validated raises`);
  return raises;
}
