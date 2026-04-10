import { NextRequest, NextResponse } from "next/server";

// Manually trigger scrape + digest send from the admin panel
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword || authHeader !== `Bearer ${adminPassword}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as { action: "scrape" | "send" | "both"; date?: string };
  const date = body.date ?? new Date().toISOString().split("T")[0];
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const headers = { authorization: `Bearer ${adminPassword}`, "Content-Type": "application/json" };

  const results: Record<string, unknown> = {};

  if (body.action === "scrape" || body.action === "both") {
    const scrapeRes = await fetch(`${baseUrl}/api/scrape?date=${date}`, {
      method: "POST",
      headers,
    });
    results.scrape = await scrapeRes.json();
  }

  if (body.action === "send" || body.action === "both") {
    const sendRes = await fetch(`${baseUrl}/api/send-digest?date=${date}`, {
      method: "POST",
      headers,
    });
    results.send = await sendRes.json();
  }

  return NextResponse.json({ success: true, results });
}
