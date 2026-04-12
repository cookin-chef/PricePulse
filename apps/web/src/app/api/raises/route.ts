import { NextRequest, NextResponse } from 'next/server';
import { getCachedRaises, setCachedRaises } from '@/lib/cache';
import { runScraper } from '@/lib/scraper';

function isWeekday(date: string): boolean {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? new Date().toISOString().slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
  }

  let raises = getCachedRaises(date);

  // Run scraper for any weekday that has no cached data (not just today)
  if (!raises && isWeekday(date)) {
    raises = await runScraper(date);
    setCachedRaises(date, raises);
  }

  raises = raises ?? [];

  return NextResponse.json(
    { raises, date, count: raises.length },
    { headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } },
  );
}
