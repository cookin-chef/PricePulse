import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword || authHeader !== `Bearer ${adminPassword}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [subsResult, logsResult] = await Promise.all([
    supabaseAdmin
      .from("subscribers")
      .select("id", { count: "exact", head: true })
      .eq("active", true),
    supabaseAdmin
      .from("digest_log")
      .select("*")
      .order("date", { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    subscriber_count: subsResult.count ?? 0,
    logs: logsResult.data ?? [],
  });
}
