import { NextRequest, NextResponse } from 'next/server';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const firm = searchParams.get('firm') ?? 'Canaccord Genuity';
  const date = searchParams.get('date') ?? new Date().toISOString().slice(0, 10);

  const nextDay = new Date(`${date}T12:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const before = nextDay.toISOString().slice(0, 10);

  const dayStart = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 1000);
  const dayEnd = Math.floor(new Date(`${date}T23:59:59Z`).getTime() / 1000);

  const results: Record<string, unknown> = { firm, date };

  // --- Yahoo Finance news search ---
  try {
    const q = encodeURIComponent(`"${firm}" "raises price target"`);
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${q}&newsCount=25&enableFuzzyQuery=false`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 0 },
    });
    const text = await res.text();
    const data = JSON.parse(text);
    const allNews = data?.news ?? [];
    results.yahoo = {
      status: res.status,
      totalArticles: allNews.length,
      onDate: allNews.filter(
        (a: { providerPublishTime: number }) =>
          a.providerPublishTime >= dayStart && a.providerPublishTime <= dayEnd,
      ).length,
      sample: allNews.slice(0, 3).map((a: { title: string; providerPublishTime: number }) => ({
        title: a.title,
        published: new Date(a.providerPublishTime * 1000).toISOString(),
      })),
    };
  } catch (e) {
    results.yahoo = { error: String(e) };
  }

  // --- Google News RSS ---
  try {
    const q = encodeURIComponent(
      `"${firm}" "raises price target" after:${date} before:${before}`,
    );
    const url = `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 0 },
    });
    const text = await res.text();
    const itemCount = (text.match(/<item>/g) ?? []).length;
    results.googleRSS = {
      status: res.status,
      itemCount,
      preview: text.slice(0, 500),
    };
  } catch (e) {
    results.googleRSS = { error: String(e) };
  }

  // --- Bing News RSS ---
  try {
    const q = encodeURIComponent(`"${firm}" "raises price target"`);
    const url = `https://www.bing.com/news/search?q=${q}&format=rss&cc=US`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 0 },
    });
    const text = await res.text();
    const itemCount = (text.match(/<item>/g) ?? []).length;
    const titleMatches = Array.from(
      text.matchAll(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/g),
      (m) => m[1],
    );
    results.bingRSS = {
      status: res.status,
      itemCount,
      titles: titleMatches.slice(0, 5),
    };
  } catch (e) {
    results.bingRSS = { error: String(e) };
  }

  return NextResponse.json(results, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
