import type { PTRaise } from '@pricepulse/shared';
import { normalizeFirmName, matchCategories } from '@pricepulse/shared';
import { batchGetCompanyInfo } from './market-cap';

// ---------------------------------------------------------------------------
// FMP API types
// ---------------------------------------------------------------------------

interface FMPItem {
  symbol: string;
  publishedDate: string; // "YYYY-MM-DD HH:MM:SS"
  newsURL: string;
  newsTitle: string;
  analystName: string;
  priceTarget: number;
  adjPriceTarget?: number;
  priceWhenPosted?: number;
  newsPublisher?: string;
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

/** Fetch one page from FMP. Returns empty array on error. */
async function fetchFMPPage(apiKey: string, page: number): Promise<FMPItem[]> {
  const url = `https://financialmodelingprep.com/stable/price-target-latest-news?page=${page}&apikey=${apiKey}`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      console.warn(`[scraper] FMP page ${page} HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      console.warn(`[scraper] FMP page ${page} non-array response`);
      return [];
    }
    return data as FMPItem[];
  } catch (e) {
    console.warn(`[scraper] FMP page ${page} error:`, e);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function runScraper(date: string): Promise<PTRaise[]> {
  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey) {
    console.error('[scraper] FMP_API_KEY not set');
    return [];
  }

  console.log(`[scraper] Running for ${date}`);

  // Paginate newest-first until we've gone past the target date
  const MAX_PAGES = 20;
  const matching: FMPItem[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const items = await fetchFMPPage(apiKey, page);
    if (items.length === 0) break;

    let passedDate = true;

    for (const item of items) {
      const itemDate = item.publishedDate?.slice(0, 10) ?? '';
      if (itemDate === date) {
        matching.push(item);
        passedDate = false;
      } else if (itemDate > date) {
        passedDate = false; // newer, keep paginating
      }
      // older than date: leave passedDate = true
    }

    if (passedDate) break; // every item on this page is older than target date
  }

  console.log(`[scraper] ${matching.length} FMP items on ${date}`);

  // Deduplicate by ticker + firm
  const seen = new Set<string>();
  const candidates: FMPItem[] = [];
  for (const item of matching) {
    const key = `${item.symbol.toUpperCase()}:${item.analystCompany}`;
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(item);
    }
  }

  // Filter to our watched firms
  const firmMatched = candidates.filter((item) => normalizeFirmName(item.analystCompany) !== null);
  console.log(`[scraper] ${firmMatched.length} from watched firms`);

  if (firmMatched.length === 0) return [];

  // Batch company info (name + market cap) from Yahoo Finance
  const tickers = Array.from(new Set(firmMatched.map((i) => i.symbol.toUpperCase())));
  const infoMap = await batchGetCompanyInfo(tickers);

  const raises: PTRaise[] = [];

  for (const item of firmMatched) {
    const ticker = item.symbol.toUpperCase();
    const firmConfig = normalizeFirmName(item.analystCompany)!;

    const new_pt = item.priceTarget;
    if (!new_pt || new_pt <= 0) continue;

    const old_pt = parseOldPT(item.newsTitle);

    // Skip if this is a cut (new PT lower than old)
    if (old_pt !== null && new_pt <= old_pt) continue;

    const pct_change =
      old_pt != null && old_pt > 0
        ? Math.round(((new_pt - old_pt) / old_pt) * 1000) / 10
        : null;

    const info = infoMap.get(ticker);
    const companyName = info?.name ?? ticker;
    const bucket = info?.bucket ?? null;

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
      bucket: bucket ?? firmConfig.bucket, // fall back to firm's designated bucket
      sector: null,
      tags: matchCategories(companyName, null),
      date,
      source_url: item.newsURL,
    });
  }

  raises.sort((a, b) => (b.pct_change ?? 0) - (a.pct_change ?? 0));
  console.log(`[scraper] ${raises.length} raises`);
  return raises;
}
