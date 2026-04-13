import { NextRequest, NextResponse } from 'next/server';
import { normalizeFirmName } from '@pricepulse/shared';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? new Date().toISOString().slice(0, 10);

  const results: Record<string, unknown> = { date };

  // --- FMP API test ---
  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey) {
    results.fmp = { error: 'FMP_API_KEY env var not set' };
  } else {
    try {
      const url = `https://financialmodelingprep.com/stable/price-target-latest-news?page=0&apikey=${apiKey}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(10000),
        next: { revalidate: 0 },
      });
      const data = await res.json();
      const items: Array<{
        symbol: string;
        publishedDate: string;
        analystCompany: string;
        priceTarget: number;
        newsTitle: string;
      }> = Array.isArray(data) ? data : [];

      const onDate = items.filter((i) => i.publishedDate?.slice(0, 10) === date);
      const watchedOnDate = onDate.filter((i) => normalizeFirmName(i.analystCompany) !== null);

      results.fmp = {
        status: res.status,
        totalPage0: items.length,
        onDate: onDate.length,
        watchedFirmsOnDate: watchedOnDate.length,
        recentDates: Array.from(new Set(items.slice(0, 10).map((i) => i.publishedDate?.slice(0, 10)))),
        watchedSample: watchedOnDate.slice(0, 5).map((i) => ({
          symbol: i.symbol,
          firm: i.analystCompany,
          priceTarget: i.priceTarget,
          title: i.newsTitle,
        })),
      };
    } catch (e) {
      results.fmp = { error: String(e) };
    }
  }

  return NextResponse.json(results, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
