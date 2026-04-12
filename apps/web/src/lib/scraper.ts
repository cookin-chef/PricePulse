import type { PTRaise } from '@pricepulse/shared';
import { FIRMS, normalizeFirmName, matchCategories } from '@pricepulse/shared';
import { batchGetMarketCapBuckets } from './market-cap';

const USER_AGENT =
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const ALL_FIRM_NAMES = FIRMS.map((f) => f.name);

// ---------------------------------------------------------------------------
// Title parser
// ---------------------------------------------------------------------------

interface ParsedRaise {
  ticker: string | null;
  company_name: string | null;
  firm: string | null;
  old_pt: number | null;
  new_pt: number | null;
  rating: string | null;
}

function parseDollar(s: string): number | null {
  const n = parseFloat(s.replace(/[$,]/g, ''));
  return isNaN(n) ? null : n;
}

function parseTitleForRaise(title: string): ParsedRaise {
  const result: ParsedRaise = {
    ticker: null,
    company_name: null,
    firm: null,
    old_pt: null,
    new_pt: null,
    rating: null,
  };

  // Firm
  const firmConfig = normalizeFirmName(title);
  if (firmConfig) result.firm = firmConfig.name;

  // Ticker — prefer (TICK) pattern, fall back to leading all-caps word before "PT"
  const parenM = title.match(/\(([A-Z]{1,5})\)/);
  if (parenM) {
    result.ticker = parenM[1];
    // Company name = text before the parenthesised ticker
    const compM = title.match(/^([\w\s,.'&-]+?)\s*\([A-Z]{1,5}\)/);
    if (compM) result.company_name = compM[1].trim();
  } else {
    // "TICK PT Raised …" or "TICK: Firm raises …"
    const leadM = title.match(/^([A-Z]{1,5})\b[\s:]/);
    if (leadM) result.ticker = leadM[1];
  }

  // Price targets — handle multiple formats:
  //   "to $22 from $15"  |  "to $22 From $15"  |  "to $22"
  //   "to 22 from 15"    |  "raised … to $22"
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

// ---------------------------------------------------------------------------
// Google News RSS fetcher
// ---------------------------------------------------------------------------

interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
}

async function fetchGoogleNewsRSS(firmName: string, date: string): Promise<NewsItem[]> {
  // Search for firm + PT raise language, filtered to target date window
  const nextDay = new Date(`${date}T12:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const before = nextDay.toISOString().slice(0, 10);

  // Two query variants to maximise coverage
  const queries = [
    `"${firmName}" "raises price target" after:${date} before:${before}`,
    `"${firmName}" "price target" "raised" after:${date} before:${before}`,
  ];

  const allItems: NewsItem[] = [];

  for (const q of queries) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, text/xml' },
        signal: AbortSignal.timeout(10000),
        next: { revalidate: 0 },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      allItems.push(...parseRSSItems(xml));
    } catch {
      // skip this query on error
    }
  }

  // Deduplicate by title
  const seen = new Set<string>();
  return allItems.filter((i) => {
    if (seen.has(i.title)) return false;
    seen.add(i.title);
    return true;
  });
}

function parseRSSItems(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemRx = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;

  while ((m = itemRx.exec(xml)) !== null) {
    const block = m[1];

    const rawTitle =
      block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] ??
      block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
      '';

    const link =
      block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ??
      block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1] ??
      '';

    const pubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '';

    const title = rawTitle
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();

    // Only keep PT raise articles
    const isPTRaise =
      /raises?|lifts?|bumps?|hikes?|boosts?|increased?/i.test(title) &&
      /price\s*target|\bpt\b/i.test(title);

    if (title && isPTRaise) {
      items.push({ title, link, pubDate });
    }
  }

  return items;
}

// ---------------------------------------------------------------------------
// Main scraper
// ---------------------------------------------------------------------------

export async function runScraper(date: string): Promise<PTRaise[]> {
  console.log(`[scraper] Google News RSS scrape for: ${date}`);

  // Fetch all firms with max 5 concurrent
  const allItems: { item: NewsItem; firmName: string }[] = [];

  for (let i = 0; i < ALL_FIRM_NAMES.length; i += 5) {
    const batch = ALL_FIRM_NAMES.slice(i, i + 5);
    const batchResults = await Promise.all(
      batch.map(async (firmName) => {
        const items = await fetchGoogleNewsRSS(firmName, date);
        return items.map((item) => ({ item, firmName }));
      }),
    );
    batchResults.flat().forEach((x) => allItems.push(x));
  }

  console.log(`[scraper] ${allItems.length} candidate items`);

  // Parse titles
  const candidates: Array<{ ticker: string; parsed: ParsedRaise; sourceUrl: string }> = [];

  for (const { item, firmName } of allItems) {
    const parsed = parseTitleForRaise(item.title);
    if (!parsed.firm) parsed.firm = firmName;
    if (!parsed.ticker || !parsed.new_pt) continue;

    candidates.push({
      ticker: parsed.ticker.toUpperCase(),
      parsed,
      sourceUrl: item.link,
    });
  }

  // Deduplicate by ticker + firm
  const seen = new Set<string>();
  const unique = candidates.filter(({ ticker, parsed }) => {
    const key = `${ticker}:${parsed.firm ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`[scraper] ${unique.length} unique candidates after dedup`);

  // Batch market-cap lookups
  const bucketMap = await batchGetMarketCapBuckets(unique.map((c) => c.ticker));

  // Filter: firm bucket must match stock's market-cap bucket
  const raises: PTRaise[] = [];

  for (const { ticker, parsed, sourceUrl } of unique) {
    const bucket = bucketMap.get(ticker);
    if (!bucket) continue; // null = ≥$10B or lookup failed

    const firmConfig = parsed.firm ? normalizeFirmName(parsed.firm) : null;
    if (!firmConfig || firmConfig.bucket !== bucket) continue;

    const companyName = parsed.company_name ?? ticker;
    const tags = matchCategories(companyName, null);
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
      tags,
      date,
      source_url: sourceUrl,
    });
  }

  raises.sort((a, b) => (b.pct_change ?? 0) - (a.pct_change ?? 0));
  console.log(`[scraper] ${raises.length} validated raises`);
  return raises;
}
