import { NextRequest, NextResponse } from "next/server";
import { getCachedRaises, invalidateRaisesCache } from "@/lib/raises-cache";

/**
 * POST /api/scrape
 *
 * Called by:
 *  - Vercel Cron at 5:30 AM PST (Mon–Fri)
 *  - Admin "Refresh" button for on-demand updates
 *
 * Auth: Bearer <ADMIN_PASSWORD>  (set CRON_SECRET=<same value> in Vercel
 *       so the cron job header matches automatically)
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const adminPassword = process.env.ADMIN_PASSWORD;

  // If ADMIN_PASSWORD is not set, allow all calls (useful for local dev)
  if (adminPassword && authHeader !== `Bearer ${adminPassword}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const date =
    new URL(req.url).searchParams.get("date") ??
    new Date().toISOString().split("T")[0];

  // Bust the cache so getCachedRaises runs the scraper fresh
  invalidateRaisesCache();

  // Immediately re-populate the cache (so the next user request is instant)
  const { raises, errors } = await getCachedRaises(date);

  return NextResponse.json({
    success: true,
    date,
    count: raises.length,
    errors,
  });
}
