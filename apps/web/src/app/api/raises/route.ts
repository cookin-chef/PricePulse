import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import type { RaisesResponse, PTRaise } from "@pricepulse/shared";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") ?? new Date().toISOString().split("T")[0];
  const bucketParam = searchParams.get("bucket");

  let query = supabaseAdmin
    .from("pt_raises")
    .select("*")
    .eq("date", date)
    .order("pct_change", { ascending: false });

  if (bucketParam) {
    const buckets = bucketParam.split(",").map(Number).filter((n) => [1, 2, 3].includes(n));
    if (buckets.length > 0) {
      query = query.in("bucket", buckets);
    }
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const raises = (data ?? []) as PTRaise[];
  const grouped: RaisesResponse["buckets"] = {
    1: raises.filter((r) => r.bucket === 1),
    2: raises.filter((r) => r.bucket === 2),
    3: raises.filter((r) => r.bucket === 3),
  };

  return NextResponse.json<RaisesResponse>({
    raises,
    date,
    buckets: grouped,
  });
}
