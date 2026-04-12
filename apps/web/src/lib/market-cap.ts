import type { MarketCapBucket } from '@pricepulse/shared';

interface CacheEntry {
  bucket: MarketCapBucket;
  expires: number;
}

const mcCache = new Map<string, CacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

/**
 * Look up a ticker's market cap bucket via Yahoo Finance.
 * Returns 1/2/3 for sub-$2B / $2-5B / $5-10B, or null if >=10B or on error.
 * Results are cached server-side for 6 hours.
 */
export async function getMarketCapBucket(ticker: string): Promise<MarketCapBucket> {
  const now = Date.now();
  const cached = mcCache.get(ticker);
  if (cached && now < cached.expires) return cached.bucket;

  try {
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(ticker)}?modules=summaryDetail`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      mcCache.set(ticker, { bucket: null, expires: now + TTL_MS });
      return null;
    }

    const data = await res.json();
    const marketCap: number | undefined =
      data?.quoteSummary?.result?.[0]?.summaryDetail?.marketCap?.raw;

    let bucket: MarketCapBucket = null;
    if (marketCap != null) {
      if (marketCap < 2_000_000_000) bucket = 1;
      else if (marketCap < 5_000_000_000) bucket = 2;
      else if (marketCap < 10_000_000_000) bucket = 3;
      // >= $10B → null (ignored per spec)
    }

    mcCache.set(ticker, { bucket, expires: now + TTL_MS });
    return bucket;
  } catch {
    // Network error or timeout — skip gracefully, don't cache to allow retry
    return null;
  }
}

/**
 * Batch market cap lookups with max 5 concurrent requests.
 */
export async function batchGetMarketCapBuckets(
  tickers: string[],
): Promise<Map<string, MarketCapBucket>> {
  const results = new Map<string, MarketCapBucket>();
  const CONCURRENCY = 5;

  for (let i = 0; i < tickers.length; i += CONCURRENCY) {
    const batch = tickers.slice(i, i + CONCURRENCY);
    const buckets = await Promise.all(batch.map((t) => getMarketCapBucket(t)));
    batch.forEach((ticker, j) => results.set(ticker, buckets[j]));
  }

  return results;
}
