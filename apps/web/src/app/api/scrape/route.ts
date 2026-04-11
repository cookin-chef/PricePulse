import { NextRequest, NextResponse } from "next/server";
import { scrapeRaises } from "@/lib/scraper";
import { supabaseAdmin } from "@/lib/supabase";
import type { ScrapeResponse } from "@pricepulse/shared";

// This route is called by Vercel Cron at 6:30 AM ET
// It can also be called manually by the admin panel

export async function POST(req: NextRequest) {
  // Verify admin password (used by both Vercel cron and manual admin triggers)
  const authHeader = req.headers.get("authorization");
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword || authHeader !== `Bearer ${adminPassword}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toISOString().split("T")[0];
  const dateParam = new URL(req.url).searchParams.get("date") ?? today;

  try {
    const { raises, errors } = await scrapeRaises(dateParam);

    if (raises.length > 0) {
      // Upsert to avoid duplicates on re-runs
      const { error: dbError } = await supabaseAdmin
        .from("pt_raises")
        .upsert(
          raises.map((r) => ({ ...r })),
          { onConflict: "ticker,firm,date", ignoreDuplicates: true }
        );

      if (dbError) {
        console.error("DB upsert error:", dbError);
        errors.push(`DB error: ${dbError.message}`);
      }
    }

    return NextResponse.json<ScrapeResponse>({
      success: true,
      count: raises.length,
      raises: raises as ScrapeResponse["raises"],
      errors,
    });
  } catch (err) {
    console.error("Scrape route error:", err);
    return NextResponse.json<ScrapeResponse>(
      {
        success: false,
        count: 0,
        raises: [],
        errors: [err instanceof Error ? err.message : "Unknown error"],
      },
      { status: 500 }
    );
  }
}
