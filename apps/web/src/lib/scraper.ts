import type { PTRaise } from '@pricepulse/shared';
import { FIRMS, normalizeFirmName, matchCategories } from '@pricepulse/shared';
import { batchGetMarketCapBuckets } from './market-cap';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** Extract all firm names from config (for search queries). */
const ALL_FIRM_NAMES = FIRMS.map((f) => f.name);

// ---------------------------------------------------------------------------
// HTML text extraction helpers
// ---------------------------------------------------------------------------

/** Strip HTML tags, decode common entities. */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Parse dollar amount strings like "$42", "42.50", "42,500" → number. */
function parseDollar(s: string): number | null {
  const cleaned = s.replace(/[$,]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
}

// ---------------------------------------------------------------------------
// PT-raise patterns
// ---------------------------------------------------------------------------

interface ParsedRaise {
  ticker: string | null;
  company_name: string | null;
  firm: string | null;
  old_pt: number | null;
  new_pt: number | null;
  rating: string | null;
}

const PT_PATTERNS = [
  // "[Firm] Raises [Company] ([TICK]) Price Target to $X From $Y, Maintains [Rating]"
  /(?:raises?|lifts?|bumps?|hikes?|boosts?)\s+(?:price\s+target\s+(?:on|for)\s+)?([A-Z][^(]{2,40})\s+\(([A-Z]{1,5})\)\s+(?:price\s+target\s+)?to\s+\$?([\d.,]+)\s+from\s+\$?([\d.,]+)/i,
  // "[Firm] Raises [TICK] Price Target to $X From $Y"
  /(?:raises?|lifts?|bumps?|hikes?|boosts?)\s+(?:price\s+target\s+(?:on|for)\s+)?([A-Z]{1,5})\s+(?:price\s+target\s+)?to\s+\$?([\d.,]+)\s+from\s+\$?([\d.,]+)/i,
  // "[Firm] Raises [Company] to $X From $Y"
  /(?:raises?|lifts?|bumps?|hikes?|boosts?)\s+([A-Z][^($]{2,40})\s+to\s+\$?([\d.,]+)\s+from\s+\$?([\d.,]+)/i,
  // "[Firm] Raises Price Target on [Company] ([TICK]) to $X"
  /raises?\s+price\s+target\s+(?:on|for)\s+([A-Z][^(]{2,40})\s+\(([A-Z]{1,5})\)\s+to\s+\$?([\d.,]+)/i,
];

function parseTitleForRaise(title: string): ParsedRaise {
  const result: ParsedRaise = {
    ticker: null,
    company_name: null,
    firm: null,
    old_pt: null,
    new_pt: null,
    rating: null,
  };

  // Try to detect firm from beginning of title
  const firmMatch = normalizeFirmName(title.split(' ').slice(0, 5).join(' '));
  if (firmMatch) result.firm = firmMatch.name;

  // Try each PT pattern
  for (const pattern of PT_PATTERNS) {
    const m = title.match(pattern);
    if (!m) continue;

    // Pattern 1: company, ticker, new_pt, old_pt
    if (m.length >= 5 && m[2] && /^[A-Z]{1,5}$/.test(m[2])) {
      result.company_name = m[1]?.trim() ?? null;
      result.ticker = m[2];
      result.new_pt = parseDollar(m[3] ?? '');
      result.old_pt = parseDollar(m[4] ?? '');
      break;
    }
    // Pattern 2: ticker only (all caps 1-5), new_pt, old_pt
    if (m[1] && /^[A-Z]{1,5}$/.test(m[1].trim())) {
      result.ticker = m[1].trim();
      result.new_pt = parseDollar(m[2] ?? '');
      result.old_pt = parseDollar(m[3] ?? '');
      break;
    }
    // Pattern 3/4: company name, new_pt (and maybe old_pt)
    result.company_name = m[1]?.trim() ?? null;
    result.new_pt = parseDollar(m[2] ?? '');
    result.old_pt = m[3] ? parseDollar(m[3]) : null;
    break;
  }

  // Extract rating from title
  const ratingM = title.match(
    /\b(buy|strong buy|overweight|outperform|accumulate|hold|neutral|market perform|underweight|sell|underperform)\b/i,
  );
  if (ratingM) result.rating = ratingM[1];

  // Extract ticker from title if not yet found (e.g. "$TICK" or "(TICK)")
  if (!result.ticker) {
    const tickM = title.match(/\(([A-Z]{1,5})\)/) ?? title.match(/\$([A-Z]{1,5})\b/);
    if (tickM) result.ticker = tickM[1];
  }

  return result;
}

// ---------------------------------------------------------------------------
// Gurufocus scraper
// ---------------------------------------------------------------------------

interface GFArticle {
  title: string;
  url: string;
  date: string;
}

async function fetchGuruFocusArticles(firmName: string, date: string): Promise<GFArticle[]> {
  const query = encodeURIComponent(`"${firmName}" "raises price target"`);
  const url = `https://www.gurufocus.com/news/index.php?action=search&keyword=${query}`;

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 0 },
    });
    if (!res.ok) return [];
    const html = await res.text();
    return parseGuruFocusSearch(html, date);
  } catch {
    return [];
  }
}

function parseGuruFocusSearch(html: string, targetDate: string): GFArticle[] {
  const articles: GFArticle[] = [];

  // Extract article blocks — gurufocus search results contain anchor tags with titles
  const linkPattern =
    /<a[^>]+href="(\/news\/\d+\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;

  while ((m = linkPattern.exec(html)) !== null) {
    const rawUrl = m[1];
    const rawTitle = stripHtml(m[2]);

    // Only keep titles that mention raising/lifting price target
    if (!/raises?|lifts?|bumps?|hikes?|boosts?/i.test(rawTitle)) continue;
    if (!/price\s*target|pt\b/i.test(rawTitle)) continue;

    // Check if the article mentions today's date (often in metadata nearby)
    const contextStart = Math.max(0, m.index - 200);
    const context = html.substring(contextStart, m.index + m[0].length + 400);
    const dateInContext =
      context.includes(targetDate) || context.includes(formatDateHuman(targetDate));

    articles.push({
      title: rawTitle,
      url: `https://www.gurufocus.com${rawUrl}`,
      date: dateInContext ? targetDate : '',
    });
  }

  return articles;
}

/** Format YYYY-MM-DD as "April 12, 2026" style for context matching. */
function formatDateHuman(date: string): string {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ---------------------------------------------------------------------------
// Main scraper entry point
// ---------------------------------------------------------------------------

export async function runScraper(date: string): Promise<PTRaise[]> {
  console.log(`[scraper] Starting scrape for date: ${date}`);

  // Fetch articles for all firms concurrently (grouped in batches of 5)
  const allArticles: { article: GFArticle; firmName: string }[] = [];

  for (let i = 0; i < ALL_FIRM_NAMES.length; i += 5) {
    const batch = ALL_FIRM_NAMES.slice(i, i + 5);
    const results = await Promise.all(
      batch.map(async (firmName) => {
        const articles = await fetchGuruFocusArticles(firmName, date);
        return articles.map((a) => ({ article: a, firmName }));
      }),
    );
    results.flat().forEach((item) => allArticles.push(item));
  }

  console.log(`[scraper] Fetched ${allArticles.length} candidate articles`);

  // Parse each article title
  const candidates: Array<{
    ticker: string;
    parsed: ParsedRaise;
    sourceUrl: string;
  }> = [];

  for (const { article, firmName } of allArticles) {
    const parsed = parseTitleForRaise(article.title);

    // Use firm from article search context if title parser didn't find one
    if (!parsed.firm) parsed.firm = firmName;

    if (!parsed.ticker || !parsed.new_pt) continue;

    candidates.push({
      ticker: parsed.ticker.toUpperCase(),
      parsed,
      sourceUrl: article.url,
    });
  }

  // Deduplicate by ticker+firm
  const seen = new Set<string>();
  const unique = candidates.filter(({ ticker, parsed }) => {
    const key = `${ticker}:${parsed.firm ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`[scraper] ${unique.length} unique candidates after dedup`);

  // Batch market cap lookups
  const tickers = unique.map((c) => c.ticker);
  const bucketMap = await batchGetMarketCapBuckets(tickers);

  // Filter: firm must match watchlist for the stock's market cap bucket
  const raises: PTRaise[] = [];

  for (const { ticker, parsed, sourceUrl } of unique) {
    const bucket = bucketMap.get(ticker);
    if (!bucket) continue; // null = >=10B or lookup failed

    const firmConfig = parsed.firm ? normalizeFirmName(parsed.firm) : null;
    if (!firmConfig) continue;
    if (firmConfig.bucket !== bucket) continue;

    const companyName = parsed.company_name ?? ticker;
    const tags = matchCategories(companyName, parsed.rating);
    const old_pt = parsed.old_pt;
    const new_pt = parsed.new_pt!;
    const pct_change =
      old_pt != null && old_pt > 0 ? Math.round(((new_pt - old_pt) / old_pt) * 1000) / 10 : null;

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

  // Sort by % change descending
  raises.sort((a, b) => (b.pct_change ?? 0) - (a.pct_change ?? 0));

  console.log(`[scraper] Returning ${raises.length} validated raises`);
  return raises;
}
