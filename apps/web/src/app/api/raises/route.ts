import { NextRequest, NextResponse } from 'next/server';
import { getCachedRaises, setCachedRaises } from '@/lib/cache';
import { runScraper } from '@/lib/scraper';

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? todayDate();

  // Validate date format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
  }

  let raises = getCachedRaises(date);

  // Auto-scrape if today's data is missing and it's a weekday
  if (!raises && date === todayDate()) {
    const day = new Date().getDay();
    if (day >= 1 && day <= 5) {
      raises = await runScraper(date);
      setCachedRaises(date, raises);
    } else {
      raises = [];
    }
  }

  raises = raises ?? [];

  return NextResponse.json(
    { raises, date, count: raises.length },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    },
  );
}
