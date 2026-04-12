import type { PTRaise } from '@pricepulse/shared';
import { FIRMS, normalizeFirmName, matchCategories } from '@pricepulse/shared';
import { batchGetMarketCapBuckets } from './market-cap';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const ALL_FIRM_NAMES = FIRMS.map((f) => f.name);

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

interface NewsItem {
  title: string;
  link: string;
}

interface ParsedRaise {
  ticker: string | null;
  company_name: string | null;
  firm: string | null;
  old_pt: number | null;
  new_pt: number | null;
  rating: string | null;
}

// ---------------------------------------------------------------------------
// Title parser
// ---------------------------------------------------------------------------

function parseDollar(s: string): number | null {
  const n = parseFloat(s.replace(/[$,]/g, ''));
  return isNaN(n) ? null : n;
}

function parseTitleForRaise(title: string): ParsedRaise {
  const result: ParsedRaise = {
    ticker: null, company_name: null, firm: null,
    old_pt: null, new_pt: null, rating: null,
  };

  // Firm
  const firmConfig = normalizeFirmName(title);
  if (firmConfig) result.firm = firmConfig.name;

  // Ticker — prefer (TICK) pattern
  const parenM = title.match(/\(([A-Z]{1,5})\)/);
  if (parenM) {
    result.ticker = parenM[1];
    const compM = title.match(/^([\w\s,.'&-]+?)\s*\([A-Z]{1,5}\)/);
    if (compM) result.company_name = compM[1].trim();
  } else {
    // Leading all-caps word e.g. "SPIR PT Raised …"
    const leadM = title.match(/^([A-Z]{1,5})\b[\s:]/);
    if (leadM && leadM[1] !== 'PT') result.ticker = leadM[1];
  }

  // Price targets: "to $22 from $15", "to $22 From $15", "to $22"
  const ptM = title.match(/\bto\s+\$?([\d.]+)(?:\s+[Ff]rom\s+\$?([\d.]+))?/);
  if (ptM) {
    result.new_pt = parseDollar(ptM[1]);
    result.old_pt = ptM[2] ? parseDollar(ptM[2]) : null;
  }

  // Rating
  const ratingM = title.match(
    /\b(buy|strong buy|overweight|outperform|accumulate|hold|neutral|market perform|underweight|sell|underperform)\b/i,
  );
  if (ratingM) result.rating = ratingM[1];

  return result;
}

function isPTRaiseTitle(t: string): boolean {
  return (
    /raises?|lifts?|bumps?|hikes?|boosts?|increased?/i.test(t) &&
    /price\s*target|\bpt\b/i.test(t)
  );
}

// ---------------------------------------------------------------------------
// Source 1: Yahoo Finance news search  (same origin as market-cap API — reliable)
// ---------------------------------------------------------------------------

async function fetchYahooNews(firmName: string, date: string): Promise<NewsItem[]> {
  const dayStart = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 1000);
  const dayEnd = Math.floor(new Date(`${date}T23:59:59Z`).getTime() / 1000);

  const queries = [
    `"${firmName}" "raises price target"`,
    `"${firmName}" "price target" raised`,
  ];

  const items: NewsItem[] = [];

  for (const q of queries) {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&newsCount=25&enableFuzzyQuery=false&enableCorrectedQuery=false`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 0 },
      });
      if (!res.ok) continue;
      const data = await res.json();
      const articles: Array<{ title: string; link: string; providerPublishTime: number }> =
        data?.news ?? [];

      articles
        .filter(
          (a) =>
            a.providerPublishTime >= dayStart &&
            a.providerPublishTime <= dayEnd &&
            isPTRaiseTitle(a.title ?? ''),
        )
        .forEach((a) => items.push({ title: a.title, link: a.link ?? '' }));
    } catch {
      // skip
    }
  }

  return items;
}

// ---------------------------------------------------------------------------
// Source 2: Google News RSS  (public, indexes StreetInsider / Benzinga)
// ---------------------------------------------------------------------------

function parseRSSItems(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemRx = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRx.exec(xml)) !== null) {
    const block = m[1];
    const rawTitle =
      block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] ??
      block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
    const link =
      block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ??
      block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1] ?? '';
    const title = rawTitle
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    if (title && isPTRaiseTitle(title)) items.push({ title, link });
  }
  return items;
}

async function fetchGoogleNewsRSS(firmName: string, date: string): Promise<NewsItem[]> {
  const nextDay = new Date(`${date}T12:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const before = nextDay.toISOString().slice(0, 10);

  const q = encodeURIComponent(
    `"${firmName}" "raises price target" after:${date} before:${before}`,
  );
  const url = `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/xml,application/rss+xml' },
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 0 },
    });
    if (!res.ok) return [];
    return parseRSSItems(await res.text());
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Fetch from both sources and merge
// ---------------------------------------------------------------------------

async function fetchForFirm(firmName: string, date: string): Promise<NewsItem[]> {
  const [yahoo, google] = await Promise.all([
    fetchYahooNews(firmName, date),
    fetchGoogleNewsRSS(firmName, date),
  ]);

  const seen = new Set<string>();
  const merged: NewsItem[] = [];
  for (const item of [...yahoo, ...google]) {
    const key = item.title.slice(0, 60).toLowerCase();
    if (!seen.has(key)) { seen.add(key); merged.push(item); }
  }
  return merged;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function runScraper(date: string): Promise<PTRaise[]> {
  console.log(`[scraper] Running for ${date}`);

  const allItems: { item: NewsItem; firmName: string }[] = [];

  for (let i = 0; i < ALL_FIRM_NAMES.length; i += 5) {
    const batch = ALL_FIRM_NAMES.slice(i, i + 5);
    const results = await Promise.all(
      batch.map(async (firmName) => {
        const items = await fetchForFirm(firmName, date);
        return items.map((item) => ({ item, firmName }));
      }),
    );
    results.flat().forEach((x) => allItems.push(x));
  }

  console.log(`[scraper] ${allItems.length} raw items`);

  // Parse + deduplicate
  const seen = new Set<string>();
  const candidates: Array<{ ticker: string; parsed: ParsedRaise; sourceUrl: string }> = [];

  for (const { item, firmName } of allItems) {
    const parsed = parseTitleForRaise(item.title);
    if (!parsed.firm) parsed.firm = firmName;
    if (!parsed.ticker || !parsed.new_pt) continue;

    const key = `${parsed.ticker.toUpperCase()}:${parsed.firm}`;
    if (seen.has(key)) continue;
    seen.add(key);

    candidates.push({ ticker: parsed.ticker.toUpperCase(), parsed, sourceUrl: item.link });
  }

  console.log(`[scraper] ${candidates.length} unique candidates`);

  // Market-cap bucket lookup
  const bucketMap = await batchGetMarketCapBuckets(candidates.map((c) => c.ticker));

  const raises: PTRaise[] = [];

  for (const { ticker, parsed, sourceUrl } of candidates) {
    const bucket = bucketMap.get(ticker);
    if (!bucket) continue;

    const firmConfig = parsed.firm ? normalizeFirmName(parsed.firm) : null;
    if (!firmConfig || firmConfig.bucket !== bucket) continue;

    const companyName = parsed.company_name ?? ticker;
    const old_pt = parsed.old_pt;
    const new_pt = parsed.new_pt!;
    const pct_change =
      old_pt != null && old_pt > 0
        ? Math.round(((new_pt - old_pt) / old_pt) * 1000) / 10
        : null;

    raises.push({
      ticker,
      company_name: companyName,
      firm: firmConfig.name,
      analyst: null,
      old_pt,
      new_pt,
      pct_change,
      rating: parsed.rating,
      market_cap_b: null,
      bucket,
      sector: null,
      tags: matchCategories(companyName, null),
      date,
      source_url: sourceUrl,
    });
  }

  raises.sort((a, b) => (b.pct_change ?? 0) - (a.pct_change ?? 0));
  console.log(`[scraper] ${raises.length} validated raises`);
  return raises;
}
