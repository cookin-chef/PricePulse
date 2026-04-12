import { NextRequest, NextResponse } from 'next/server';
import { runScraper } from '@/lib/scraper';
import { setCachedRaises, clearCache } from '@/lib/cache';

export async function POST(request: NextRequest) {
  // Auth check
  const authHeader = request.headers.get('authorization');
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminPassword && authHeader !== `Bearer ${adminPassword}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const date: string = body.date ?? new Date().toISOString().slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
  }

  try {
    if (body.clearCache) {
      clearCache(date);
    }

    const raises = await runScraper(date);
    setCachedRaises(date, raises);

    return NextResponse.json({
      success: true,
      date,
      count: raises.length,
      raises,
    });
  } catch (err) {
    console.error('[scrape] Error:', err);
    return NextResponse.json(
      { error: 'Scraper failed', detail: String(err) },
      { status: 500 },
    );
  }
}
