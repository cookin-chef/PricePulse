import type { MarketCapBucket } from '@pricepulse/shared';

export interface CompanyInfo {
  bucket: MarketCapBucket;
  name: string | null;
  sector: string | null;
}

interface CacheEntry {
  info: CompanyInfo;
  expires: number;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/**
 * Look up a ticker's market cap bucket + company name via Yahoo Finance.
 * Uses the `price` module which provides both marketCap and shortName.
 */
async function getCompanyInfo(ticker: string): Promise<CompanyInfo> {
  const now = Date.now();
  const cached = cache.get(ticker);
  if (cached && now < cached.expires) return cached.info;

  const fallback: CompanyInfo = { bucket: null, name: null, sector: null };

  try {
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(ticker)}?modules=price%2CsummaryProfile`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      cache.set(ticker, { info: fallback, expires: now + TTL_MS });
      return fallback;
    }

    const data = await res.json();
    const result = data?.quoteSummary?.result?.[0];
    const price = result?.price;
    const profile = result?.summaryProfile;

    const marketCap: number | undefined = price?.marketCap?.raw;
    const name: string | null = price?.shortName ?? price?.longName ?? null;
    const sector: string | null = profile?.sector ?? price?.sector ?? null;

    let bucket: MarketCapBucket = null;
    if (marketCap != null) {
      if (marketCap < 2_000_000_000) bucket = 1;
      else if (marketCap < 5_000_000_000) bucket = 2;
      else if (marketCap < 10_000_000_000) bucket = 3;
    }

    const info: CompanyInfo = { bucket, name, sector };
    cache.set(ticker, { info, expires: now + TTL_MS });
    return info;
  } catch {
    return fallback;
  }
}

/** Batch company info lookups with max 5 concurrent requests. */
export async function batchGetCompanyInfo(
  tickers: string[],
): Promise<Map<string, CompanyInfo>> {
  const results = new Map<string, CompanyInfo>();
  const CONCURRENCY = 5;

  for (let i = 0; i < tickers.length; i += CONCURRENCY) {
    const batch = tickers.slice(i, i + CONCURRENCY);
    const infos = await Promise.all(batch.map((t) => getCompanyInfo(t)));
    batch.forEach((ticker, j) => results.set(ticker, infos[j]));
  }

  return results;
}

// Keep backward compat for anything that still imports this
export async function batchGetMarketCapBuckets(
  tickers: string[],
): Promise<Map<string, MarketCapBucket>> {
  const infoMap = await batchGetCompanyInfo(tickers);
  const result = new Map<string, MarketCapBucket>();
  infoMap.forEach((info, ticker) => result.set(ticker, info.bucket));
  return result;
}
