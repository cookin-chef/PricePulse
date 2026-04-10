import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendDigestEmail } from "@/lib/mailer";
import type { PTRaise, Subscriber, DigestResponse } from "@pricepulse/shared";

// Called by Vercel Cron at 7:00 AM ET

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  const adminPassword = process.env.ADMIN_PASSWORD;

  const isAuthorized =
    (cronSecret && authHeader === `Bearer ${cronSecret}`) ||
    (adminPassword && authHeader === `Bearer ${adminPassword}`);

  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toISOString().split("T")[0];
  const dateParam = new URL(req.url).searchParams.get("date") ?? today;

  // Fetch all today's raises
  const { data: raises, error: raisesError } = await supabaseAdmin
    .from("pt_raises")
    .select("*")
    .eq("date", dateParam)
    .order("pct_change", { ascending: false });

  if (raisesError) {
    return NextResponse.json({ error: raisesError.message }, { status: 500 });
  }

  // Fetch all active subscribers
  const { data: subscribers, error: subsError } = await supabaseAdmin
    .from("subscribers")
    .select("*")
    .eq("active", true);

  if (subsError) {
    return NextResponse.json({ error: subsError.message }, { status: 500 });
  }

  const raisesData = (raises ?? []) as PTRaise[];
  const subscribersData = (subscribers ?? []) as Subscriber[];

  if (raisesData.length === 0) {
    // Log empty digest
    await supabaseAdmin.from("digest_log").insert({
      date: dateParam,
      total_raises: 0,
      emails_sent: 0,
    });

    return NextResponse.json<DigestResponse>({
      success: true,
      emails_sent: 0,
      date: dateParam,
    });
  }

  // Send emails in batches to avoid rate limits
  const BATCH_SIZE = 50;
  let emailsSent = 0;

  for (let i = 0; i < subscribersData.length; i += BATCH_SIZE) {
    const batch = subscribersData.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((sub) => sendDigestEmail(sub, raisesData, dateParam))
    );

    for (const result of results) {
      if (result.status === "fulfilled" && result.value.success) {
        emailsSent++;
      } else if (result.status === "rejected") {
        console.error("Email send failed:", result.reason);
      }
    }

    // Small delay between batches
    if (i + BATCH_SIZE < subscribersData.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  // Log the digest
  await supabaseAdmin.from("digest_log").insert({
    date: dateParam,
    total_raises: raisesData.length,
    emails_sent: emailsSent,
  });

  return NextResponse.json<DigestResponse>({
    success: true,
    emails_sent: emailsSent,
    date: dateParam,
  });
}
